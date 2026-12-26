-- NEXFIT schema. Private body and account data (public.users and the tracking
-- tables) is kept apart from what other members may see (public.profiles).

create type public.member_role as enum ('member', 'admin');
create type public.account_status as enum ('active', 'suspended');
create type public.visibility as enum ('public', 'followers', 'private');
create type public.goal_type as enum ('lose_weight', 'gain_weight', 'build_muscle', 'endurance', 'general_fitness', 'recomposition');
create type public.fitness_level as enum ('beginner', 'intermediate', 'advanced');
create type public.training_location as enum ('gym', 'home', 'outdoor');
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snack');
create type public.media_kind as enum ('thumbnail', 'video', 'gif', 'image');
create type public.session_status as enum ('in_progress', 'paused', 'completed');
create type public.enrollment_status as enum ('active', 'paused', 'completed');
create type public.follow_status as enum ('pending', 'accepted');
create type public.challenge_metric as enum ('workouts', 'minutes', 'volume', 'active_days');

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- accounts ----------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role public.member_role not null default 'member',
  status public.account_status not null default 'active',
  date_of_birth date check (date_of_birth > '1900-01-01'),
  gender text check (gender in ('female', 'male', 'non_binary', 'prefer_not_to_say')),
  height_cm numeric(5, 1) check (height_cm between 100 and 250),
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references public.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  full_name text not null default '' check (char_length(full_name) <= 80),
  avatar_path text,
  bio text not null default '' check (char_length(bio) <= 280),
  visibility public.visibility not null default 'followers',
  stats_visibility public.visibility not null default 'followers',
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.fitness_goals (
  user_id uuid primary key references public.users (id) on delete cascade,
  goal public.goal_type not null,
  start_weight_kg numeric(5, 2) not null check (start_weight_kg between 30 and 350),
  target_weight_kg numeric(5, 2) not null check (target_weight_kg between 30 and 350),
  level public.fitness_level not null,
  experience_months int not null default 0 check (experience_months between 0 and 720),
  location public.training_location not null,
  days_per_week int not null check (days_per_week between 1 and 7),
  session_minutes int not null check (session_minutes between 10 and 180),
  equipment text[] not null default '{}',
  activity_level text not null default 'light' check (activity_level in ('sedentary', 'light', 'moderate', 'active')),
  diet text not null default 'none' check (char_length(diet) <= 40),
  food_restrictions text[] not null default '{}',
  water_goal_ml int not null default 2500 check (water_goal_ml between 500 and 6000),
  kcal_target_override int check (kcal_target_override between 1200 and 6000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- exercise library ----------
create table public.exercise_categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort int not null default 0,
  image_path text
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 80),
  category_slug text not null references public.exercise_categories (slug) on update cascade,
  target_muscle text not null,
  secondary_muscles text[] not null default '{}',
  -- empty means no equipment
  equipment text[] not null default '{}',
  difficulty public.fitness_level not null default 'beginner',
  instructions text[] not null default '{}',
  common_mistakes text[] not null default '{}',
  safety_tips text[] not null default '{}',
  default_sets int not null default 3 check (default_sets between 1 and 12),
  reps_min int check (reps_min between 1 and 200),
  reps_max int check (reps_max between 1 and 200),
  hold_seconds int check (hold_seconds between 5 and 7200),
  rest_seconds int not null default 60 check (rest_seconds between 0 and 600),
  met numeric(4, 1) not null default 4 check (met between 1 and 20),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((hold_seconds is not null) <> (reps_min is not null and reps_max is not null and reps_max >= reps_min))
);
create index on public.exercises (category_slug);

create table public.exercise_media (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  kind public.media_kind not null,
  -- '/media/…' ships with the app; anything else is a path in the "media" bucket
  path text not null,
  mime_type text not null,
  label text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.exercise_media (exercise_id);

create table public.favorite_exercises (
  user_id uuid not null references public.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

-- ---------- programs (owner_id null = NEXFIT program, otherwise a personal workout) ----------
create table public.workout_programs (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  owner_id uuid references public.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  objective text not null default '',
  description text not null default '',
  goals public.goal_type[] not null default '{}',
  difficulty public.fitness_level not null default 'beginner',
  location public.training_location not null default 'gym',
  equipment text[] not null default '{}',
  duration_weeks int not null default 1 check (duration_weeks between 1 and 52),
  days_per_week int not null default 1 check (days_per_week between 1 and 7),
  image_path text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.workout_programs (owner_id);

create table public.program_days (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.workout_programs (id) on delete cascade,
  day_index int not null check (day_index between 0 and 6),
  name text not null,
  unique (program_id, day_index)
);

create table public.program_exercises (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.program_days (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  sort int not null default 0,
  sets int not null default 3 check (sets between 1 and 12),
  reps_min int check (reps_min between 1 and 200),
  reps_max int check (reps_max between 1 and 200),
  hold_seconds int check (hold_seconds between 5 and 7200),
  rest_seconds int not null default 60 check (rest_seconds between 0 and 600)
);
create index on public.program_exercises (day_id);

create table public.program_enrollments (
  user_id uuid not null references public.users (id) on delete cascade,
  program_id uuid not null references public.workout_programs (id) on delete cascade,
  status public.enrollment_status not null default 'active',
  sessions_completed int not null default 0,
  started_at timestamptz not null default now(),
  primary key (user_id, program_id)
);
create unique index one_active_program on public.program_enrollments (user_id) where status = 'active';

-- ---------- workouts ----------
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  program_id uuid references public.workout_programs (id) on delete set null,
  day_id uuid references public.program_days (id) on delete set null,
  name text not null,
  status public.session_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  paused_at timestamptz,
  paused_seconds int not null default 0,
  completed_at timestamptz,
  duration_seconds int,
  calories_estimate int,
  volume_kg numeric(10, 1) not null default 0
);
create index on public.workout_sessions (user_id, completed_at desc);
create unique index one_open_session on public.workout_sessions (user_id) where status <> 'completed';

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  exercise_order int not null,
  set_number int not null,
  target_reps_min int, target_reps_max int, target_seconds int,
  rest_seconds int not null default 60,
  reps int check (reps between 0 and 1000),
  seconds int check (seconds between 0 and 14400),
  weight_kg numeric(6, 2) check (weight_kg between 0 and 1000),
  completed_at timestamptz,
  unique (session_id, exercise_order, set_number)
);
create index on public.workout_sets (user_id, exercise_id, completed_at desc);

-- ---------- body and nutrition ----------
create table public.weight_records (
  user_id uuid not null references public.users (id) on delete cascade,
  recorded_on date not null default current_date,
  weight_kg numeric(5, 2) not null check (weight_kg between 30 and 350),
  primary key (user_id, recorded_on)
);
create table public.body_measurements (
  user_id uuid not null references public.users (id) on delete cascade,
  recorded_on date not null default current_date,
  waist_cm numeric(5, 1) check (waist_cm between 30 and 250),
  chest_cm numeric(5, 1) check (chest_cm between 30 and 250),
  arm_cm numeric(5, 1) check (arm_cm between 10 and 100),
  thigh_cm numeric(5, 1) check (thigh_cm between 20 and 150),
  primary key (user_id, recorded_on)
);
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  serving text not null,
  kcal int not null, protein_g numeric(5, 1) not null, carbs_g numeric(5, 1) not null, fat_g numeric(5, 1) not null
);
create table public.nutrition_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  logged_on date not null default current_date,
  meal public.meal_type not null,
  food_name text not null check (char_length(food_name) between 1 and 120),
  servings numeric(5, 2) not null default 1 check (servings > 0 and servings <= 50),
  kcal int not null check (kcal between 0 and 10000),
  protein_g numeric(6, 1) not null default 0 check (protein_g between 0 and 1000),
  carbs_g numeric(6, 1) not null default 0 check (carbs_g between 0 and 2000),
  fat_g numeric(6, 1) not null default 0 check (fat_g between 0 and 1000),
  created_at timestamptz not null default now()
);
create index on public.nutrition_records (user_id, logged_on);
create table public.water_records (
  user_id uuid not null references public.users (id) on delete cascade,
  logged_on date not null default current_date,
  ml int not null default 0 check (ml between 0 and 20000),
  primary key (user_id, logged_on)
);
create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  path text not null unique,
  pose text not null default 'front' check (pose in ('front', 'side', 'back')),
  taken_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index on public.progress_photos (user_id, taken_on);

-- ---------- community ----------
create table public.followers (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  status public.follow_status not null default 'pending',
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index on public.followers (following_id);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null default 'update' check (kind in ('update', 'workout', 'milestone')),
  body text not null default '' check (char_length(body) <= 2000),
  media_path text,
  media_type text check (media_type in ('image', 'video')),
  -- a frozen, author-approved summary; never a live link to private data
  workout_summary jsonb,
  visibility public.visibility not null default 'followers',
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check ((media_path is null) = (media_type is null)),
  check (body <> '' or media_path is not null or workout_summary is not null)
);
create index on public.community_posts (created_at desc);
create index on public.community_posts (author_id, created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now()
);
create index on public.comments (post_id, created_at);

create table public.likes (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '',
  metric public.challenge_metric not null,
  target int not null check (target > 0),
  is_weekly boolean not null default false,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  image_path text,
  created_at timestamptz not null default now()
);
create table public.challenge_participants (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

-- ---------- coach, site images ----------
create table public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now()
);
create index on public.coach_messages (user_id, created_at);
create table public.coach_usage (
  user_id uuid not null references public.users (id) on delete cascade,
  used_on date not null default current_date,
  count int not null default 0,
  primary key (user_id, used_on)
);
create table public.site_images (
  key text primary key,
  path text,
  alt text not null default '',
  description text not null default ''
);

create trigger touch before update on public.users for each row execute function public.touch_updated_at();
create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.fitness_goals for each row execute function public.touch_updated_at();
create trigger touch before update on public.exercises for each row execute function public.touch_updated_at();
create trigger touch before update on public.workout_programs for each row execute function public.touch_updated_at();
