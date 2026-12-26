-- NEXFIT: complete database. Run once, in an empty Supabase project (SQL Editor > New query > paste > Run).
begin;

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


-- Row Level Security, column privileges and storage policies.
create schema if not exists private;
grant usage on schema private to authenticated, anon;

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = (select auth.uid()) and role = 'admin' and status = 'active') $$;
create function private.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = (select auth.uid()) and status = 'active') $$;
create function private.account_active(member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.users where id = member and status = 'active') $$;
create function private.follows(member uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.followers where follower_id = (select auth.uid()) and following_id = member and status = 'accepted') $$;
create function private.can_view_post(author uuid, vis public.visibility, hidden boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select author = (select auth.uid()) or private.is_admin() or (
    not hidden and private.account_active(author) and vis <> 'private' and (
      private.follows(author)
      or (vis = 'public' and exists (select 1 from public.profiles where id = author and visibility = 'public'))
    )) $$;
grant execute on all functions in schema private to authenticated, anon;

-- new accounts
create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, email) values (new.id, coalesce(new.email, ''));
  insert into public.profiles (id, username, full_name)
  values (new.id, 'athlete_' || substr(replace(new.id::text, '-', ''), 1, 12),
          left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();
create function private.sync_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin update public.users set email = coalesce(new.email, '') where id = new.id; return new; end $$;
create trigger on_auth_email_changed after update of email on auth.users for each row execute function private.sync_email();

-- the server decides whether a follow needs approval
create function private.set_follow_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.status := case when (select visibility from public.profiles where id = new.following_id) = 'public' then 'accepted' else 'pending' end::public.follow_status;
  return new;
end $$;
create trigger follow_status before insert on public.followers for each row execute function private.set_follow_status();

-- ---------- privileges: start from nothing, grant what each role needs ----------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.exercise_categories, public.exercises, public.exercise_media, public.site_images to anon;
grant select on all tables in schema public to authenticated;
revoke select on public.coach_usage from authenticated;
grant update (date_of_birth, gender, height_cm, unit_system) on public.users to authenticated;
grant update (username, full_name, avatar_path, bio, visibility, stats_visibility, onboarded_at) on public.profiles to authenticated;
grant insert, update, delete on public.fitness_goals, public.weight_records, public.body_measurements, public.nutrition_records,
  public.water_records, public.progress_photos to authenticated;
grant insert, delete on public.favorite_exercises, public.likes, public.comments, public.challenge_participants, public.followers, public.coach_messages, public.post_reports to authenticated;
grant update (status) on public.followers to authenticated;
grant insert (author_id, kind, body, media_path, media_type, workout_summary, visibility), delete, update (body, visibility) on public.community_posts to authenticated;
grant insert, update, delete on public.exercise_categories, public.exercises, public.exercise_media, public.challenges, public.site_images, public.foods,
  public.workout_programs, public.program_days, public.program_exercises to authenticated;
grant insert (user_id, program_id, status), update (status), delete on public.program_enrollments to authenticated;
grant delete on public.workout_sessions to authenticated;
grant update (reps, seconds, weight_kg, completed_at) on public.workout_sets to authenticated;
grant all on all tables in schema public to service_role;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- accounts ----------
create policy "read own account" on public.users for select to authenticated using (id = (select auth.uid()));
create policy "update own account" on public.users for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "read visible profiles" on public.profiles for select to authenticated using (
  id = (select auth.uid()) or private.is_admin() or (private.account_active(id) and (visibility <> 'private' or private.follows(id))));
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- strictly private tables: owner only, not even admins ----------
do $$ declare t text; begin
  foreach t in array array['fitness_goals','weight_records','body_measurements','nutrition_records','water_records','progress_photos','favorite_exercises','program_enrollments','workout_sessions','workout_sets','coach_messages'] loop
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------- library ----------
create policy "read categories" on public.exercise_categories for select using (true);
create policy "admins manage" on public.exercise_categories for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "read published" on public.exercises for select using (is_published or private.is_admin());
create policy "admins manage" on public.exercises for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "read media" on public.exercise_media for select using (true);
create policy "admins manage" on public.exercise_media for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "read site images" on public.site_images for select using (true);
create policy "admins manage" on public.site_images for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "read foods" on public.foods for select to authenticated using (true);
create policy "admins manage" on public.foods for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "read programs" on public.workout_programs for select to authenticated using (
  owner_id = (select auth.uid()) or (owner_id is null and (is_published or private.is_admin())));
create policy "manage own or admin" on public.workout_programs for all to authenticated
  using (owner_id = (select auth.uid()) or (owner_id is null and private.is_admin()))
  with check (owner_id = (select auth.uid()) or (owner_id is null and private.is_admin()));
create policy "read days" on public.program_days for select to authenticated using (exists (select 1 from public.workout_programs p where p.id = program_id));
create policy "manage days" on public.program_days for all to authenticated
  using (exists (select 1 from public.workout_programs p where p.id = program_id and (p.owner_id = (select auth.uid()) or (p.owner_id is null and private.is_admin()))))
  with check (exists (select 1 from public.workout_programs p where p.id = program_id and (p.owner_id = (select auth.uid()) or (p.owner_id is null and private.is_admin()))));
create policy "read day exercises" on public.program_exercises for select to authenticated using (exists (select 1 from public.program_days d where d.id = day_id));
create policy "manage day exercises" on public.program_exercises for all to authenticated
  using (exists (select 1 from public.program_days d join public.workout_programs p on p.id = d.program_id where d.id = day_id and (p.owner_id = (select auth.uid()) or (p.owner_id is null and private.is_admin()))))
  with check (exists (select 1 from public.program_days d join public.workout_programs p on p.id = d.program_id where d.id = day_id and (p.owner_id = (select auth.uid()) or (p.owner_id is null and private.is_admin()))));

-- ---------- community ----------
create policy "read follows" on public.followers for select to authenticated using (
  follower_id = (select auth.uid()) or following_id = (select auth.uid()));
create policy "follow" on public.followers for insert to authenticated with check (
  follower_id = (select auth.uid()) and private.is_active() and exists (select 1 from public.profiles p where p.id = following_id));
create policy "approve requests" on public.followers for update to authenticated using (following_id = (select auth.uid())) with check (following_id = (select auth.uid()));
create policy "unfollow or remove" on public.followers for delete to authenticated using (follower_id = (select auth.uid()) or following_id = (select auth.uid()));

create policy "read visible posts" on public.community_posts for select to authenticated using (private.can_view_post(author_id, visibility, is_hidden));
create policy "publish" on public.community_posts for insert to authenticated with check (author_id = (select auth.uid()) and private.is_active()
  and (media_path is null or split_part(media_path, '/', 1) = (select auth.uid())::text));
create policy "edit own" on public.community_posts for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own or moderate" on public.community_posts for delete to authenticated using (author_id = (select auth.uid()) or private.is_admin());
create policy "read comments" on public.comments for select to authenticated using (exists (select 1 from public.community_posts p where p.id = post_id));
create policy "comment" on public.comments for insert to authenticated with check (author_id = (select auth.uid()) and private.is_active() and exists (select 1 from public.community_posts p where p.id = post_id));
create policy "delete comment" on public.comments for delete to authenticated using (
  author_id = (select auth.uid()) or private.is_admin() or exists (select 1 from public.community_posts p where p.id = post_id and p.author_id = (select auth.uid())));
create policy "read likes" on public.likes for select to authenticated using (exists (select 1 from public.community_posts p where p.id = post_id));
create policy "like" on public.likes for insert to authenticated with check (user_id = (select auth.uid()) and private.is_active() and exists (select 1 from public.community_posts p where p.id = post_id));
create policy "unlike" on public.likes for delete to authenticated using (user_id = (select auth.uid()));
create policy "read reports" on public.post_reports for select to authenticated using (reporter_id = (select auth.uid()) or private.is_admin());
create policy "report" on public.post_reports for insert to authenticated with check (reporter_id = (select auth.uid()) and exists (select 1 from public.community_posts p where p.id = post_id));
create policy "dismiss reports" on public.post_reports for delete to authenticated using (private.is_admin());
create policy "read challenges" on public.challenges for select to authenticated using (true);
create policy "admins manage" on public.challenges for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "read own participation" on public.challenge_participants for select to authenticated using (user_id = (select auth.uid()) or private.is_admin());
create policy "join" on public.challenge_participants for insert to authenticated with check (user_id = (select auth.uid()) and private.is_active()
  and exists (select 1 from public.challenges c where c.id = challenge_id and c.ends_on >= current_date));
create policy "leave" on public.challenge_participants for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('media', 'media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']),
  ('post-media', 'post-media', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']),
  ('progress-photos', 'progress-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "admins manage media" on storage.objects for all to authenticated
  using (bucket_id = 'media' and private.is_admin()) with check (bucket_id = 'media' and private.is_admin());
create policy "own progress photos" on storage.objects for all to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own post media" on storage.objects for all to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = (select auth.uid())::text and private.is_active());
create policy "media of visible posts" on storage.objects for select to authenticated
  using (bucket_id = 'post-media' and exists (select 1 from public.community_posts p where p.media_path = storage.objects.name));


-- Workout lifecycle. Sessions can only change through these functions, so
-- durations, volume and leaderboards are always computed by the database.

create function public.start_workout(p_day_id uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); open_id uuid; new_id uuid; d record;
begin
  if me is null or not private.is_active() then raise exception 'not allowed' using errcode = '42501'; end if;
  select id into open_id from public.workout_sessions where user_id = me and status <> 'completed';
  if open_id is not null then return open_id; end if;
  select pd.id, pd.name as day_name, p.id as program_id, p.name as program_name, p.owner_id into d
  from public.program_days pd join public.workout_programs p on p.id = pd.program_id
  where pd.id = p_day_id and (p.owner_id = me or (p.owner_id is null and p.is_published));
  if not found then raise exception 'workout not found' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.program_exercises where day_id = p_day_id) then
    raise exception 'this workout has no exercises yet' using errcode = 'P0001';
  end if;
  insert into public.workout_sessions (user_id, program_id, day_id, name)
  values (me, d.program_id, d.id, case when d.owner_id is null then d.program_name || ': ' || d.day_name else d.program_name end) returning id into new_id;
  insert into public.workout_sets (session_id, user_id, exercise_id, exercise_order, set_number, target_reps_min, target_reps_max, target_seconds, rest_seconds)
  select new_id, me, x.exercise_id, x.ord, s, x.reps_min, x.reps_max, x.hold_seconds, x.rest_seconds
  from (select *, (row_number() over (order by sort, id) - 1)::int as ord from public.program_exercises where day_id = p_day_id) x
  cross join lateral generate_series(1, x.sets) s;
  return new_id;
end $$;

create function public.pause_workout(p_session_id uuid) returns void language sql security definer set search_path = '' as $$
  update public.workout_sessions set status = 'paused', paused_at = now()
  where id = p_session_id and user_id = auth.uid() and status = 'in_progress' $$;
create function public.resume_workout(p_session_id uuid) returns void language sql security definer set search_path = '' as $$
  update public.workout_sessions set status = 'in_progress', paused_seconds = paused_seconds + extract(epoch from now() - paused_at)::int, paused_at = null
  where id = p_session_id and user_id = auth.uid() and status = 'paused' $$;

create function public.finish_workout(p_session_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); s public.workout_sessions; secs int; kg numeric; avg_met numeric; vol numeric; done int; total int;
begin
  select * into s from public.workout_sessions where id = p_session_id and user_id = me and status <> 'completed' for update;
  if not found then raise exception 'no open workout' using errcode = 'P0002'; end if;
  select count(*), coalesce(sum(coalesce(w.reps, 0) * coalesce(w.weight_kg, 0)), 0), avg(e.met) into done, vol, avg_met
  from public.workout_sets w join public.exercises e on e.id = w.exercise_id where w.session_id = s.id and w.completed_at is not null;
  if done = 0 then raise exception 'complete at least one set before finishing' using errcode = 'P0001'; end if;
  secs := greatest(1, extract(epoch from now() - s.started_at)::int - s.paused_seconds
    - case when s.paused_at is not null then extract(epoch from now() - s.paused_at)::int else 0 end);
  select weight_kg into kg from public.weight_records where user_id = me order by recorded_on desc limit 1;
  update public.workout_sessions set status = 'completed', completed_at = now(), paused_at = null, duration_seconds = secs, volume_kg = vol,
    -- MET estimate: kcal = MET x body weight (kg) x hours, capped at 4 hours
    calories_estimate = case when kg is null then null else round(avg_met * kg * least(secs, 14400) / 3600.0) end
  where id = s.id;
  delete from public.workout_sets where session_id = s.id and completed_at is null;
  update public.program_enrollments e set sessions_completed = e.sessions_completed + 1
  where e.user_id = me and e.program_id = s.program_id and e.status = 'active' returning e.sessions_completed into done;
  if found then
    select duration_weeks * days_per_week into total from public.workout_programs where id = s.program_id;
    if done >= total then update public.program_enrollments set status = 'completed' where user_id = me and program_id = s.program_id; end if;
  end if;
end $$;

create function public.enroll_program(p_program_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.workout_programs where id = p_program_id and ((owner_id is null and is_published) or owner_id = me)) then
    raise exception 'program not found' using errcode = 'P0002'; end if;
  update public.program_enrollments set status = 'paused' where user_id = me and status = 'active' and program_id <> p_program_id;
  insert into public.program_enrollments (user_id, program_id) values (me, p_program_id)
  on conflict (user_id, program_id) do update set
    sessions_completed = case when public.program_enrollments.status = 'completed' then 0 else public.program_enrollments.sessions_completed end,
    started_at = case when public.program_enrollments.status = 'completed' then now() else public.program_enrollments.started_at end,
    status = 'active';
end $$;

create function public.add_water(p_date date, p_ml int) returns int language sql set search_path = '' as $$
  insert into public.water_records as w (user_id, logged_on, ml) values (auth.uid(), p_date, greatest(p_ml, 0))
  on conflict (user_id, logged_on) do update set ml = least(20000, greatest(0, w.ml + p_ml)) returning ml $$;

-- ---------- optional public statistics ----------
create function public.member_stats(p_member uuid) returns table (workouts int, minutes int, volume_kg numeric, active_weeks int, followers int, following int)
language plpgsql stable security definer set search_path = '' as $$
declare allowed boolean;
begin
  select p.id = auth.uid() or (private.account_active(p.id) and (
      (p.stats_visibility = 'public' and p.visibility = 'public') or (p.stats_visibility <> 'private' and private.follows(p.id))))
    into allowed from public.profiles p where p.id = p_member;
  if not coalesce(allowed, false) then return; end if;
  return query select count(*)::int, coalesce(sum(s.duration_seconds) / 60, 0)::int, coalesce(sum(s.volume_kg), 0),
    count(distinct date_trunc('week', s.completed_at))::int,
    (select count(*)::int from public.followers f where f.following_id = p_member and f.status = 'accepted'),
    (select count(*)::int from public.followers f where f.follower_id = p_member and f.status = 'accepted')
  from public.workout_sessions s where s.user_id = p_member and s.status = 'completed';
end $$;

create function public.challenge_leaderboard(p_challenge_id uuid) returns table (user_id uuid, username text, full_name text, avatar_path text, score int, place int)
language sql stable security definer set search_path = '' as $$
  with c as (select * from public.challenges where id = p_challenge_id and auth.uid() is not null),
  scores as (
    select cp.user_id, (case c.metric
      when 'workouts' then count(s.id)
      when 'minutes' then coalesce(sum(s.duration_seconds) / 60, 0)
      when 'volume' then coalesce(sum(s.volume_kg), 0)
      when 'active_days' then count(distinct s.completed_at::date) end)::int as score
    from c join public.challenge_participants cp on cp.challenge_id = c.id
    left join public.workout_sessions s on s.user_id = cp.user_id and s.status = 'completed' and s.completed_at::date between c.starts_on and c.ends_on
    where private.account_active(cp.user_id)
    group by cp.user_id, c.metric)
  -- private members still compete, but stay anonymous to everyone else
  select case when v.show then p.id end, case when v.show then p.username end,
         case when v.show then p.full_name else 'Private member' end, case when v.show then p.avatar_path end,
         scores.score, (rank() over (order by scores.score desc))::int
  from scores join public.profiles p on p.id = scores.user_id
  cross join lateral (select p.visibility <> 'private' or p.id = auth.uid() or private.follows(p.id) as show) v
  order by scores.score desc, p.username limit 50 $$;
create function public.challenge_counts() returns table (challenge_id uuid, participants int) language sql stable security definer set search_path = '' as $$
  select challenge_id, count(*)::int from public.challenge_participants where auth.uid() is not null group by 1 $$;

-- one fresh weekly competition, created the first time a member opens the community each week
create function public.ensure_weekly_challenge() returns void language plpgsql security definer set search_path = '' as $$
declare monday date := date_trunc('week', current_date)::date; pick int := extract(week from current_date)::int % 3;
begin
  if auth.uid() is null then return; end if;
  perform pg_advisory_xact_lock(710001);
  if exists (select 1 from public.challenges where is_weekly and starts_on = monday) then return; end if;
  insert into public.challenges (title, description, metric, target, is_weekly, starts_on, ends_on) values (
    (array['Three sessions this week', 'Move for 120 minutes', 'Lift 10 tonnes'])[pick + 1],
    (array['Finish three workouts between Monday and Sunday. Any program counts.', 'Collect 120 training minutes before Sunday night.', 'Move a combined 10,000 kg this week. Every completed set with weight counts.'])[pick + 1],
    (array['workouts', 'minutes', 'volume'])[pick + 1]::public.challenge_metric, (array[3, 120, 10000])[pick + 1], true, monday, monday + 6);
end $$;

-- ---------- coach quota ----------
create function public.consume_coach_message(p_limit int) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not private.is_active() then return false; end if;
  insert into public.coach_usage as u (user_id, count) values (auth.uid(), 1)
  on conflict (user_id, used_on) do update set count = u.count + 1 returning count into n;
  return n <= p_limit;
end $$;

-- ---------- administration ----------
create function public.admin_set_member(p_member uuid, p_role public.member_role, p_status public.account_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_member = auth.uid() then raise exception 'you cannot change your own access' using errcode = 'P0001'; end if;
  update public.users set role = p_role, status = p_status where id = p_member;
end $$;
create function public.admin_list_members(p_search text default '', p_limit int default 50, p_offset int default 0)
returns table (id uuid, email text, username text, full_name text, avatar_path text, role public.member_role, status public.account_status, created_at timestamptz, workouts int, total int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query select u.id, u.email, p.username, p.full_name, p.avatar_path, u.role, u.status, u.created_at,
    (select count(*)::int from public.workout_sessions s where s.user_id = u.id and s.status = 'completed'), (count(*) over ())::int
  from public.users u join public.profiles p on p.id = u.id
  where p_search = '' or strpos(lower(u.email || ' ' || p.username || ' ' || p.full_name), lower(p_search)) > 0
  order by u.created_at desc limit least(p_limit, 100) offset p_offset;
end $$;
create function public.admin_moderate_post(p_post uuid, p_hidden boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.community_posts set is_hidden = p_hidden where id = p_post;
end $$;
-- aggregates only: administrators never read an individual's body or nutrition data
create function public.admin_analytics() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return jsonb_build_object(
    'members', (select count(*) from public.users),
    'new_members_30d', (select count(*) from public.users where created_at > now() - interval '30 days'),
    'active_members_7d', (select count(distinct user_id) from public.workout_sessions where completed_at > now() - interval '7 days'),
    'workouts_7d', (select count(*) from public.workout_sessions where completed_at > now() - interval '7 days'),
    'posts_7d', (select count(*) from public.community_posts where created_at > now() - interval '7 days'),
    'open_reports', (select count(*) from public.post_reports),
    'weekly', (select jsonb_agg(jsonb_build_object('week', w::date, 'workouts', (select count(*) from public.workout_sessions s where s.completed_at >= w and s.completed_at < w + interval '7 days'),
        'signups', (select count(*) from public.users u where u.created_at >= w and u.created_at < w + interval '7 days')) order by w)
      from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '7 days') w),
    'top_exercises', (select coalesce(jsonb_agg(t), '[]') from (select e.name, count(*) as sets from public.workout_sets s join public.exercises e on e.id = s.exercise_id
      where s.completed_at > now() - interval '30 days' group by e.name order by count(*) desc limit 8) t));
end $$;

create function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid() $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;


-- Generated by `npm run seed:build` from /content. Do not edit by hand.


insert into public.exercise_categories (slug, name, sort) values
  ('chest', 'Chest', 0),
  ('back', 'Back', 1),
  ('shoulders', 'Shoulders', 2),
  ('biceps', 'Biceps', 3),
  ('triceps', 'Triceps', 4),
  ('legs', 'Legs', 5),
  ('glutes', 'Glutes', 6),
  ('abs', 'Abs', 7),
  ('full-body', 'Full body', 8),
  ('cardio', 'Cardio', 9)
on conflict (slug) do nothing;

insert into public.exercises (slug, name, category_slug, target_muscle, secondary_muscles, equipment, difficulty, instructions, common_mistakes, safety_tips, default_sets, reps_min, reps_max, hold_seconds, rest_seconds, met) values
  ('barbell-bench-press', 'Barbell bench press', 'chest', 'Chest', array['Triceps', 'Front shoulders']::text[], array['Barbell', 'Bench']::text[], 'intermediate', array['Lie with your eyes under the bar, feet flat, and squeeze your shoulder blades together.', 'Take a grip slightly wider than your shoulders and unrack over your chest.', 'Lower the bar to your mid chest with your elbows about 45 to 70 degrees from your body.', 'Press up and slightly back until your arms are straight.']::text[], array['Bouncing the bar off the chest.', 'Letting the elbows flare straight out to the sides.', 'Lifting the hips off the bench.']::text[], array['Use a spotter or set the safety arms at chest height when you train close to your limit.', 'Wrap your thumbs around the bar.']::text[], 4, 6, 10, null, 120, 5),
  ('push-up', 'Push-up', 'chest', 'Chest', array['Triceps', 'Front shoulders', 'Core']::text[], '{}', 'beginner', array['Place your hands slightly wider than your shoulders and form a straight line from head to heels.', 'Brace your abs and squeeze your glutes.', 'Lower until your chest is just above the floor.', 'Push the floor away until your arms are straight.']::text[], array['Sagging hips.', 'Reaching with the chin instead of the chest.', 'Cutting the range short.']::text[], array['Raise your hands on a bench if you cannot keep a straight line.', 'Use push-up handles if your wrists hurt.']::text[], 3, 8, 15, null, 60, 3.8),
  ('incline-push-up', 'Incline push-up', 'chest', 'Chest', array['Triceps', 'Front shoulders']::text[], '{}', 'beginner', array['Place your hands on a sturdy box, bench or counter.', 'Step back until your body is one straight line.', 'Lower your chest to the edge.', 'Press back up without locking your elbows hard.']::text[], array['Bending at the hips.', 'Standing too close to the box.']::text[], array['Check that the surface cannot slide or tip.']::text[], 3, 10, 15, null, 60, 3.5),
  ('incline-dumbbell-press', 'Incline dumbbell press', 'chest', 'Upper chest', array['Front shoulders', 'Triceps']::text[], array['Dumbbells', 'Bench']::text[], 'intermediate', array['Set the bench to 30 to 45 degrees and rest the dumbbells on your thighs.', 'Kick them up one at a time and hold them over your upper chest.', 'Lower until your elbows are just below the bench line.', 'Press up and slightly inward.']::text[], array['Setting the bench too upright, which turns it into a shoulder press.', 'Clashing the dumbbells together at the top.']::text[], array['Lower the dumbbells to your thighs to finish; do not drop them from the top.']::text[], 3, 8, 12, null, 90, 5),
  ('chest-dip', 'Chest dip', 'chest', 'Lower chest', array['Triceps', 'Front shoulders']::text[], array['Dip bars']::text[], 'advanced', array['Support yourself on the bars with straight arms.', 'Lean your torso forward and tuck your chin.', 'Lower until your upper arms are parallel to the floor.', 'Press back up while keeping the lean.']::text[], array['Dropping quickly into the bottom.', 'Shrugging the shoulders to the ears.']::text[], array['Skip deep dips if you have shoulder pain.', 'Build up with bench dips or an assisted machine first.']::text[], 3, 6, 12, null, 120, 5),
  ('standing-cable-fly', 'Standing cable fly', 'chest', 'Chest', array['Front shoulders']::text[], array['Cable machine']::text[], 'intermediate', array['Set both pulleys above shoulder height and stand centered with a slight stagger.', 'Open your arms with a soft bend in the elbows.', 'Bring your hands together in a wide arc in front of your lower chest.', 'Pause, then return slowly until you feel a stretch.']::text[], array['Turning the movement into a press.', 'Using weight that pulls you backward.']::text[], array['Stop the return when your hands are level with your chest.']::text[], 3, 10, 15, null, 60, 3.5),
  ('barbell-deadlift', 'Barbell deadlift', 'back', 'Back and hips', array['Glutes', 'Hamstrings', 'Forearms']::text[], array['Barbell']::text[], 'advanced', array['Stand with the bar over the middle of your feet, about hip width apart.', 'Hinge down, grip outside your knees and pull your chest up until your back is flat.', 'Take the slack out of the bar and brace.', 'Push the floor away, keeping the bar against your legs, and stand tall.', 'Reverse the movement under control.']::text[], array['Rounding the lower back.', 'Letting the bar drift away from the legs.', 'Leaning back at the top.']::text[], array['Stop the set as soon as you can no longer keep your back flat.', 'Start light and learn the hinge before adding load.']::text[], 4, 4, 6, null, 180, 6),
  ('bent-over-row', 'Bent-over barbell row', 'back', 'Upper back and lats', array['Biceps', 'Lower back']::text[], array['Barbell']::text[], 'intermediate', array['Hinge forward until your torso is around 45 degrees or lower.', 'Let the bar hang with straight arms and brace.', 'Pull the bar to your lower ribs, leading with the elbows.', 'Lower it until your arms are straight.']::text[], array['Standing up during the pull.', 'Jerking the weight with the hips.']::text[], array['Stop the set as soon as you can no longer keep your back flat.']::text[], 4, 8, 10, null, 90, 5),
  ('pull-up', 'Pull-up', 'back', 'Lats', array['Biceps', 'Forearms']::text[], array['Pull-up bar']::text[], 'advanced', array['Hang from the bar with palms facing away, hands wider than your shoulders.', 'Pull your shoulder blades down first.', 'Drive your elbows toward your ribs until your chin clears the bar.', 'Lower all the way to a straight-arm hang.']::text[], array['Kicking or swinging to get up.', 'Stopping halfway down.']::text[], array['Use a band or assisted machine until you own 3 clean reps.', 'Step down from the bar; do not drop.']::text[], 4, 4, 10, null, 120, 6),
  ('lat-pulldown', 'Lat pulldown', 'back', 'Lats', array['Biceps']::text[], array['Cable machine']::text[], 'beginner', array['Set the pad snug on your thighs and take a wide overhand grip.', 'Sit tall with a slight backward lean.', 'Pull the bar to your upper chest, elbows down.', 'Let it rise slowly until your arms are straight.']::text[], array['Pulling the bar behind the neck.', 'Swinging the torso to move the weight.']::text[], array['Keep hold of the bar until the stack is down.']::text[], 3, 10, 12, null, 75, 3.5),
  ('seated-cable-row', 'Seated cable row', 'back', 'Mid back', array['Biceps', 'Forearms']::text[], array['Cable machine']::text[], 'beginner', array['Sit with your knees slightly bent and feet on the platform.', 'Reach forward with a long spine.', 'Pull the handle to your stomach and squeeze your shoulder blades.', 'Return until your arms are straight.']::text[], array['Rocking back and forth.', 'Shrugging the shoulders.']::text[], array['Pick up and return the handle with bent knees, not a rounded back.']::text[], 3, 10, 12, null, 75, 3.5),
  ('one-arm-dumbbell-row', 'One-arm dumbbell row', 'back', 'Lats', array['Biceps', 'Rear shoulders']::text[], array['Dumbbells', 'Bench']::text[], 'beginner', array['Place one knee and hand on the bench, other foot on the floor.', 'Let the dumbbell hang under your shoulder.', 'Pull it toward your hip, keeping the elbow close.', 'Lower it fully before the next rep. Repeat on the other side.']::text[], array['Twisting the torso.', 'Pulling to the armpit instead of the hip.']::text[], array['Keep your back flat and your neck in line with it.']::text[], 3, 8, 12, null, 60, 4),
  ('overhead-press', 'Overhead press', 'shoulders', 'Shoulders', array['Triceps', 'Core']::text[], array['Barbell']::text[], 'intermediate', array['Hold the bar at your collarbone with hands just outside your shoulders.', 'Squeeze your glutes and brace.', 'Press straight up, moving your head back slightly to clear the bar.', 'Finish with the bar over the middle of your feet, then lower with control.']::text[], array['Arching the lower back.', 'Pressing the bar forward around the face.']::text[], array['Lower the weight if you cannot press without leaning back.', 'Use a rack with safety pins.']::text[], 4, 6, 8, null, 120, 5),
  ('lateral-raise', 'Dumbbell lateral raise', 'shoulders', 'Side shoulders', '{}', array['Dumbbells']::text[], 'beginner', array['Stand tall with the dumbbells at your sides.', 'Raise your arms out to the sides with a soft bend in the elbows.', 'Stop at shoulder height.', 'Lower for about two seconds.']::text[], array['Swinging the weights up.', 'Raising the hands higher than the elbows.']::text[], array['Choose a light weight; this is a small muscle.']::text[], 3, 12, 15, null, 60, 3.5),
  ('front-raise', 'Dumbbell front raise', 'shoulders', 'Front shoulders', array['Upper chest']::text[], array['Dumbbells']::text[], 'beginner', array['Hold the dumbbells in front of your thighs.', 'Raise them forward with nearly straight arms.', 'Stop at shoulder height.', 'Lower slowly.']::text[], array['Leaning back to lift.', 'Going far above shoulder height.']::text[], array['Stop if you feel pinching at the front of the shoulder.']::text[], 3, 10, 12, null, 60, 3.5),
  ('pike-push-up', 'Pike push-up', 'shoulders', 'Shoulders', array['Triceps']::text[], '{}', 'intermediate', array['From a push-up position, walk your feet in and lift your hips high.', 'Look toward your feet.', 'Bend your elbows and lower your head in front of your hands.', 'Press back to the start.']::text[], array['Dropping the hips into a normal push-up.', 'Flaring the elbows wide.']::text[], array['Work over a mat and lower slowly to protect your head and neck.']::text[], 3, 6, 12, null, 90, 4),
  ('face-pull', 'Cable face pull', 'shoulders', 'Rear shoulders and upper back', array['Biceps']::text[], array['Cable machine']::text[], 'beginner', array['Set a rope at about face height and step back.', 'Hold the rope with straight arms and a tall posture.', 'Pull toward your face with high elbows and spread the rope.', 'Pause, then return slowly.']::text[], array['Using so much weight that you lean back.', 'Dropping the elbows.']::text[], array['Keep the movement smooth; never jerk the cable toward your face.']::text[], 3, 12, 15, null, 60, 3.5),
  ('barbell-curl', 'Barbell curl', 'biceps', 'Biceps', array['Forearms']::text[], array['Barbell']::text[], 'beginner', array['Stand tall with the bar at arm''s length, palms forward.', 'Pin your elbows to your sides.', 'Curl the bar toward your shoulders.', 'Lower until your arms are straight.']::text[], array['Swinging the hips.', 'Letting the elbows drift forward.']::text[], array['Use an EZ bar if a straight bar hurts your wrists.']::text[], 3, 8, 12, null, 75, 3.5),
  ('hammer-curl', 'Dumbbell hammer curl', 'biceps', 'Biceps and forearms', '{}', array['Dumbbells']::text[], 'beginner', array['Hold the dumbbells with palms facing each other.', 'Keep your upper arms still.', 'Curl up with thumbs leading.', 'Lower slowly.']::text[], array['Rotating the wrists during the rep.', 'Rushing the way down.']::text[], array['Keep your wrists straight.']::text[], 3, 10, 12, null, 60, 3.5),
  ('chin-up', 'Chin-up', 'biceps', 'Biceps and lats', array['Forearms']::text[], array['Pull-up bar']::text[], 'intermediate', array['Hang with palms facing you, hands shoulder width apart.', 'Pull your shoulders down and brace.', 'Pull until your chin is over the bar.', 'Lower to a full hang.']::text[], array['Half reps.', 'Craning the neck to reach the bar.']::text[], array['Use a band for assistance when form breaks down.']::text[], 3, 5, 10, null, 120, 6),
  ('cable-curl', 'Cable curl', 'biceps', 'Biceps', array['Forearms']::text[], array['Cable machine']::text[], 'beginner', array['Attach a straight bar to the low pulley and step back.', 'Stand tall with elbows by your sides.', 'Curl the bar up while keeping tension on the cable.', 'Lower with control.']::text[], array['Leaning back.', 'Letting the stack touch down between reps.']::text[], array['Stand on a stable, dry surface.']::text[], 3, 12, 15, null, 60, 3.5),
  ('incline-dumbbell-curl', 'Incline dumbbell curl', 'biceps', 'Biceps', array['Forearms']::text[], array['Dumbbells', 'Bench']::text[], 'intermediate', array['Sit back on a bench set to about 55 to 60 degrees.', 'Let your arms hang straight down, palms forward.', 'Curl without moving your upper arms.', 'Lower to a full stretch.']::text[], array['Pulling the elbows forward.', 'Lifting the head and shoulders.']::text[], array['Start lighter than your standing curl; the stretch makes it harder.']::text[], 3, 8, 12, null, 75, 3.5),
  ('triceps-pushdown', 'Triceps pushdown', 'triceps', 'Triceps', '{}', array['Cable machine']::text[], 'beginner', array['Stand close to the high pulley with a slight forward lean.', 'Pin your elbows to your sides.', 'Push the bar down until your arms are straight.', 'Let it rise until your forearms pass horizontal.']::text[], array['Using the shoulders to push.', 'Letting the elbows travel.']::text[], array['Keep your wrists in line with your forearms.']::text[], 3, 10, 15, null, 60, 3.5),
  ('overhead-triceps-extension', 'Overhead triceps extension', 'triceps', 'Triceps', array['Shoulders']::text[], array['Dumbbells']::text[], 'beginner', array['Hold one dumbbell overhead with both hands under the top plate.', 'Keep your elbows pointing forward.', 'Lower the dumbbell behind your head.', 'Extend your arms to the top.']::text[], array['Flaring the elbows.', 'Arching the lower back.']::text[], array['Check that the dumbbell plates are secure before you lift it overhead.']::text[], 3, 10, 12, null, 60, 3.5),
  ('skull-crusher', 'Lying triceps extension', 'triceps', 'Triceps', '{}', array['Barbell', 'Bench']::text[], 'intermediate', array['Lie on a bench and hold the bar over your shoulders with a narrow grip.', 'Tilt your upper arms slightly toward your head.', 'Bend only at the elbows to lower the bar just behind your forehead.', 'Extend back to the top.']::text[], array['Moving the upper arms.', 'Lowering too fast.']::text[], array['Use a light load and a spotter; the bar passes over your face.']::text[], 3, 8, 12, null, 75, 3.5),
  ('bench-dip', 'Bench dip', 'triceps', 'Triceps', array['Front shoulders', 'Chest']::text[], array['Bench']::text[], 'beginner', array['Sit on the edge of a bench with your hands beside your hips.', 'Walk your feet out and slide your hips off the edge.', 'Bend your elbows straight back to about 90 degrees.', 'Press up until your arms are straight.']::text[], array['Going too deep.', 'Letting the hips drift away from the bench.']::text[], array['Bend your knees to make it easier.', 'Avoid this one if the front of your shoulder hurts.']::text[], 3, 8, 15, null, 60, 3.8),
  ('close-grip-push-up', 'Close-grip push-up', 'triceps', 'Triceps', array['Chest', 'Front shoulders']::text[], '{}', 'intermediate', array['Place your hands directly under your shoulders or slightly closer.', 'Hold a straight line from head to heels.', 'Lower with elbows brushing your ribs.', 'Press back up.']::text[], array['Elbows flaring outward.', 'Hips sagging.']::text[], array['Keep hands at least a few centimeters apart to spare your wrists.']::text[], 3, 6, 12, null, 60, 3.8),
  ('barbell-back-squat', 'Barbell back squat', 'legs', 'Quads and glutes', array['Hamstrings', 'Lower back']::text[], array['Barbell']::text[], 'intermediate', array['Set the bar on your upper back and step out of the rack.', 'Stand about shoulder width with toes slightly out.', 'Brace, then sit down between your hips.', 'Go to at least parallel if you can keep your heels down.', 'Drive up through the whole foot.']::text[], array['Heels lifting.', 'Knees collapsing inward.', 'Folding forward out of the bottom.']::text[], array['Set the safety bars just below your lowest position.', 'Keep your breath and brace until you pass the hardest point.']::text[], 4, 5, 8, null, 150, 6),
  ('goblet-squat', 'Goblet squat', 'legs', 'Quads and glutes', array['Core']::text[], array['Dumbbells']::text[], 'beginner', array['Hold a dumbbell vertically against your chest.', 'Stand slightly wider than hip width.', 'Squat down with your elbows moving inside your knees.', 'Stand up tall.']::text[], array['Letting the weight pull you forward.', 'Rounding at the bottom.']::text[], array['Only go as deep as you can with flat feet.']::text[], 3, 10, 12, null, 75, 5),
  ('bodyweight-squat', 'Bodyweight squat', 'legs', 'Quads and glutes', '{}', '{}', 'beginner', array['Stand shoulder width with toes slightly out.', 'Reach your arms forward as you sit down and back.', 'Lower until your thighs are about parallel to the floor.', 'Stand up and squeeze your glutes.']::text[], array['Weight shifting onto the toes.', 'Knees caving in.']::text[], array['Sit to a chair if you are still building strength.']::text[], 3, 12, 20, null, 45, 5),
  ('reverse-lunge', 'Dumbbell reverse lunge', 'legs', 'Quads and glutes', array['Hamstrings']::text[], array['Dumbbells']::text[], 'beginner', array['Stand tall with a dumbbell in each hand.', 'Step one foot back and lower the knee toward the floor.', 'Keep most of your weight on the front foot.', 'Push through the front heel to stand. Repeat on the other side.']::text[], array['Stepping onto a tightrope; keep the feet hip width.', 'Slamming the back knee down.']::text[], array['Do them without weight until you are steady.']::text[], 3, 8, 12, null, 75, 4.5),
  ('romanian-deadlift', 'Romanian deadlift', 'legs', 'Hamstrings and glutes', array['Lower back']::text[], array['Barbell']::text[], 'intermediate', array['Stand holding the bar at your hips with soft knees.', 'Push your hips back and slide the bar down your thighs.', 'Stop when you feel a strong stretch, usually below the knee.', 'Drive your hips forward to stand.']::text[], array['Bending the knees into a squat.', 'Rounding to reach lower.']::text[], array['Stop the set as soon as you can no longer keep your back flat.']::text[], 3, 8, 10, null, 120, 5),
  ('leg-press', 'Leg press', 'legs', 'Quads and glutes', array['Hamstrings']::text[], array['Machine']::text[], 'beginner', array['Sit with your back and hips flat on the pad.', 'Place your feet shoulder width on the platform.', 'Release the safeties and lower until your knees are near 90 degrees.', 'Press up without locking your knees.']::text[], array['Hips rolling off the pad at the bottom.', 'Snapping the knees straight.']::text[], array['Re-engage the safeties before you take your feet off.']::text[], 3, 10, 12, null, 90, 5),
  ('leg-extension', 'Leg extension', 'legs', 'Quads', '{}', array['Machine']::text[], 'beginner', array['Line your knees up with the machine''s pivot.', 'Set the roller just above your feet.', 'Straighten your legs and pause.', 'Lower for two to three seconds.']::text[], array['Swinging the weight up.', 'Lifting the hips off the seat.']::text[], array['Reduce the range if your knees hurt.']::text[], 3, 12, 15, null, 60, 3.5),
  ('standing-calf-raise', 'Standing calf raise', 'legs', 'Calves', '{}', array['Dumbbells']::text[], 'beginner', array['Stand tall holding dumbbells at your sides.', 'Rise onto the balls of your feet as high as you can.', 'Hold for one second.', 'Lower slowly until your heels touch down.']::text[], array['Bouncing through the reps.', 'Rolling onto the outside of the foot.']::text[], array['Hold a wall with one hand if you lose balance.']::text[], 3, 12, 20, null, 45, 3.5),
  ('bulgarian-split-squat', 'Bulgarian split squat', 'legs', 'Quads and glutes', array['Hamstrings']::text[], array['Dumbbells', 'Bench']::text[], 'advanced', array['Rest the top of your back foot on a bench behind you.', 'Hold dumbbells at your sides.', 'Lower straight down until your front thigh is near parallel.', 'Push through the front foot to stand. Repeat on the other side.']::text[], array['Standing too close to the bench.', 'Pushing off the back leg.']::text[], array['Learn the balance with body weight first.']::text[], 3, 8, 10, null, 90, 5),
  ('wall-sit', 'Wall sit', 'legs', 'Quads', array['Glutes']::text[], '{}', 'beginner', array['Lean your back against a wall.', 'Slide down until your knees are at about 90 degrees.', 'Keep your heels under your knees.', 'Hold and breathe steadily.']::text[], array['Pushing on the thighs with the hands.', 'Holding the breath.']::text[], array['Slide up a little if your knees hurt.']::text[], 3, null, null, 40, 60, 3.5),
  ('barbell-hip-thrust', 'Barbell hip thrust', 'glutes', 'Glutes', array['Hamstrings']::text[], array['Barbell', 'Bench']::text[], 'intermediate', array['Rest your upper back on a bench and roll the padded bar over your hips.', 'Plant your feet so your shins are vertical at the top.', 'Drive your hips up until your torso is level.', 'Squeeze for a second, then lower.']::text[], array['Arching the lower back at the top.', 'Feet too far from or too close to the body.']::text[], array['Always use a bar pad.', 'Make sure the bench cannot slide.']::text[], 4, 8, 12, null, 90, 5),
  ('glute-bridge', 'Glute bridge', 'glutes', 'Glutes', array['Hamstrings', 'Core']::text[], '{}', 'beginner', array['Lie on your back with knees bent and feet flat.', 'Tuck your pelvis slightly.', 'Lift your hips until your body is straight from shoulders to knees.', 'Pause, then lower with control.']::text[], array['Pushing through the toes.', 'Overextending the lower back.']::text[], array['Move slowly if your hamstrings tend to cramp.']::text[], 3, 12, 20, null, 45, 3.5),
  ('donkey-kick', 'Donkey kick', 'glutes', 'Glutes', array['Hamstrings', 'Core']::text[], '{}', 'beginner', array['Start on hands and knees with a flat back.', 'Keep one knee bent at 90 degrees.', 'Push that heel toward the ceiling until the thigh is level.', 'Lower without touching down. Repeat on the other side.']::text[], array['Arching the back to lift higher.', 'Rotating the hips open.']::text[], array['Put a mat or towel under your knees.']::text[], 3, 12, 15, null, 45, 3.5),
  ('dumbbell-step-up', 'Dumbbell step-up', 'glutes', 'Glutes and quads', array['Hamstrings']::text[], array['Dumbbells']::text[], 'beginner', array['Stand in front of a sturdy box around knee height.', 'Place one whole foot on top.', 'Push through that heel to stand up on the box.', 'Step down slowly. Finish one side, then switch.']::text[], array['Pushing off with the back foot.', 'Dropping down off the box.']::text[], array['Check that the box is stable and start without weight.']::text[], 3, 8, 12, null, 75, 5),
  ('plank', 'Plank', 'abs', 'Core', array['Shoulders', 'Glutes']::text[], '{}', 'beginner', array['Rest on your forearms with elbows under your shoulders.', 'Step back into a straight line.', 'Tuck your pelvis and squeeze your glutes.', 'Hold and keep breathing.']::text[], array['Hips too high or sagging.', 'Holding the breath.']::text[], array['End the set when your lower back starts to work.']::text[], 3, null, null, 40, 45, 3),
  ('crunch', 'Crunch', 'abs', 'Abs', '{}', '{}', 'beginner', array['Lie on your back with knees bent and fingertips by your ears.', 'Breathe out and curl your ribs toward your hips.', 'Lift your shoulder blades off the floor.', 'Lower slowly.']::text[], array['Pulling on the neck.', 'Sitting all the way up.']::text[], array['Keep a fist of space between chin and chest.']::text[], 3, 12, 20, null, 45, 3),
  ('hanging-leg-raise', 'Hanging leg raise', 'abs', 'Abs', array['Hip flexors', 'Forearms']::text[], array['Pull-up bar']::text[], 'advanced', array['Hang from the bar with straight arms.', 'Brace and stop any swing.', 'Raise your legs until they are level, curling the pelvis up.', 'Lower slowly without swinging.']::text[], array['Using momentum.', 'Only lifting with the hip flexors.']::text[], array['Bend your knees to make it manageable.']::text[], 3, 8, 12, null, 75, 4),
  ('dead-bug', 'Dead bug', 'abs', 'Deep core', array['Hip flexors']::text[], '{}', 'beginner', array['Lie on your back with arms up and knees over your hips.', 'Press your lower back into the floor.', 'Extend the opposite arm and leg.', 'Return to the middle and switch sides.']::text[], array['Lower back lifting off the floor.', 'Moving too fast.']::text[], array['Shorten the reach if your back arches.']::text[], 3, 8, 12, null, 45, 3),
  ('lying-leg-raise', 'Lying leg raise', 'abs', 'Lower abs', array['Hip flexors']::text[], '{}', 'intermediate', array['Lie flat with your arms by your sides.', 'Press your lower back down.', 'Raise your legs until they are vertical.', 'Lower until just above the floor.']::text[], array['Back arching on the way down.', 'Dropping the legs.']::text[], array['Stop higher, or bend your knees, if your back lifts.']::text[], 3, 10, 15, null, 60, 3.5),
  ('burpee', 'Burpee', 'full-body', 'Full body', array['Chest', 'Quads', 'Core']::text[], '{}', 'intermediate', array['From standing, squat and place your hands on the floor.', 'Jump or step back to a push-up position and lower your chest.', 'Push up and bring your feet back in.', 'Jump up and reach overhead.']::text[], array['Landing with stiff legs.', 'Letting the hips sag.']::text[], array['Step instead of jumping to lower the impact.']::text[], 3, 8, 12, null, 75, 8),
  ('kettlebell-swing', 'Kettlebell swing', 'full-body', 'Glutes and hamstrings', array['Back', 'Shoulders', 'Core']::text[], array['Kettlebell']::text[], 'intermediate', array['Stand with the kettlebell a step in front of you.', 'Hinge and hike it back between your legs.', 'Snap your hips forward so it floats to chest height.', 'Let it fall and hinge again at the last moment.']::text[], array['Squatting instead of hinging.', 'Lifting with the arms.']::text[], array['Clear the space in front of you.', 'Stop the set as soon as you can no longer keep your back flat.']::text[], 4, 12, 20, null, 75, 9),
  ('barbell-thruster', 'Barbell thruster', 'full-body', 'Quads and shoulders', array['Glutes', 'Triceps', 'Core']::text[], array['Barbell']::text[], 'advanced', array['Hold the bar on the front of your shoulders with high elbows.', 'Squat down with an upright torso.', 'Drive up hard and use the momentum to press overhead.', 'Bring the bar back to your shoulders and go straight into the next rep.']::text[], array['Pressing before the legs are finished.', 'Elbows dropping in the squat.']::text[], array['Start with an empty bar to learn the timing.']::text[], 4, 6, 10, null, 120, 8),
  ('farmers-carry', 'Farmer''s carry', 'full-body', 'Grip and upper back', array['Core', 'Calves']::text[], array['Dumbbells']::text[], 'beginner', array['Pick up two heavy dumbbells with a flat back.', 'Stand tall with your shoulders down.', 'Walk with short, quick steps.', 'Set them down with control.']::text[], array['Leaning to one side.', 'Shrugging the shoulders.']::text[], array['Check that your path is clear.']::text[], 3, null, null, 40, 75, 6),
  ('jumping-jack', 'Jumping jack', 'cardio', 'Heart and lungs', array['Calves', 'Shoulders']::text[], '{}', 'beginner', array['Stand with feet together and arms at your sides.', 'Jump your feet out while raising your arms.', 'Jump back to the start.', 'Keep a steady rhythm.']::text[], array['Landing flat-footed.', 'Stiff knees.']::text[], array['Step side to side for a low-impact version.']::text[], 3, null, null, 45, 30, 8),
  ('high-knees', 'High knees', 'cardio', 'Heart and lungs', array['Quads', 'Core', 'Calves']::text[], '{}', 'beginner', array['Run in place on the balls of your feet.', 'Drive each knee to hip height.', 'Pump your arms.', 'Stay tall.']::text[], array['Leaning back.', 'Heavy landings.']::text[], array['March instead of running if your joints complain.']::text[], 4, null, null, 30, 30, 8),
  ('mountain-climber', 'Mountain climber', 'cardio', 'Core and cardio', array['Shoulders', 'Quads']::text[], '{}', 'intermediate', array['Start in a push-up position with shoulders over your hands.', 'Drive one knee toward your chest.', 'Switch legs quickly.', 'Keep your hips level.']::text[], array['Bouncing the hips.', 'Hands creeping forward.']::text[], array['Slow down when your form slips.']::text[], 4, null, null, 30, 30, 8),
  ('treadmill-run', 'Treadmill run', 'cardio', 'Heart and lungs', array['Quads', 'Calves', 'Glutes']::text[], array['Treadmill']::text[], 'beginner', array['Clip on the safety key and start at a walk.', 'Build to a pace where you can still speak in short sentences.', 'Land under your hips with quick, light steps.', 'Cool down for at least three minutes.']::text[], array['Holding the handrails.', 'Overstriding.']::text[], array['Straddle the belt when you start it.', 'Stop if you feel dizzy or have chest pain.']::text[], 1, null, null, 1200, 60, 9),
  ('jump-rope', 'Jump rope', 'cardio', 'Heart and lungs', array['Calves', 'Shoulders', 'Forearms']::text[], array['Jump rope']::text[], 'intermediate', array['Hold the handles at hip height with elbows close.', 'Turn the rope with your wrists.', 'Jump just high enough to clear it.', 'Land softly on the balls of your feet.']::text[], array['Jumping too high.', 'Swinging with the whole arm.']::text[], array['Use a mat or wooden floor to reduce impact.']::text[], 5, null, null, 60, 45, 11),
  ('stationary-bike', 'Stationary bike', 'cardio', 'Heart and lungs', array['Quads', 'Glutes', 'Calves']::text[], array['Stationary bike']::text[], 'beginner', array['Set the saddle so your knee stays slightly bent at the bottom.', 'Warm up for three to five minutes.', 'Hold a steady cadence of 80 to 95 turns per minute.', 'Adjust resistance to stay at your target effort.']::text[], array['Saddle too low.', 'Bouncing on the saddle at high cadence.']::text[], array['Lower the resistance if your knees hurt.']::text[], 1, null, null, 1200, 60, 7),
  ('rowing-machine', 'Rowing machine', 'cardio', 'Full body cardio', array['Back', 'Quads', 'Glutes', 'Biceps']::text[], array['Rowing machine']::text[], 'beginner', array['Start with shins vertical and arms long.', 'Push with your legs first.', 'Swing your torso back slightly, then pull the handle to your ribs.', 'Return in reverse: arms, body, legs.']::text[], array['Pulling with the arms too early.', 'Rounding the back at the front.']::text[], array['Stop the set as soon as you can no longer keep your back flat.']::text[], 1, null, null, 900, 60, 7)
on conflict (slug) do nothing;

insert into public.exercise_media (exercise_id, kind, path, mime_type, label, sort)
select e.id, m.kind::public.media_kind, m.path, m.mime, m.label, m.sort from (values
  ('barbell-bench-press', 'thumbnail', '/media/exercises/barbell-bench-press.webp', 'image/webp', '', 0),
  ('barbell-bench-press', 'video', '/media/exercises/barbell-bench-press.mp4', 'video/mp4', '', 1),
  ('barbell-bench-press', 'video', '/media/exercises/barbell-bench-press.webm', 'video/webm', '', 2),
  ('barbell-bench-press', 'image', '/media/exercises/barbell-bench-press-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-bench-press', 'image', '/media/exercises/barbell-bench-press-end.webp', 'image/webp', 'Working position', 4),
  ('push-up', 'thumbnail', '/media/exercises/push-up.webp', 'image/webp', '', 0),
  ('push-up', 'video', '/media/exercises/push-up.mp4', 'video/mp4', '', 1),
  ('push-up', 'video', '/media/exercises/push-up.webm', 'video/webm', '', 2),
  ('push-up', 'image', '/media/exercises/push-up-start.webp', 'image/webp', 'Start position', 3),
  ('push-up', 'image', '/media/exercises/push-up-end.webp', 'image/webp', 'Working position', 4),
  ('incline-push-up', 'thumbnail', '/media/exercises/incline-push-up.webp', 'image/webp', '', 0),
  ('incline-push-up', 'video', '/media/exercises/incline-push-up.mp4', 'video/mp4', '', 1),
  ('incline-push-up', 'video', '/media/exercises/incline-push-up.webm', 'video/webm', '', 2),
  ('incline-push-up', 'image', '/media/exercises/incline-push-up-start.webp', 'image/webp', 'Start position', 3),
  ('incline-push-up', 'image', '/media/exercises/incline-push-up-end.webp', 'image/webp', 'Working position', 4),
  ('incline-dumbbell-press', 'thumbnail', '/media/exercises/incline-dumbbell-press.webp', 'image/webp', '', 0),
  ('incline-dumbbell-press', 'video', '/media/exercises/incline-dumbbell-press.mp4', 'video/mp4', '', 1),
  ('incline-dumbbell-press', 'video', '/media/exercises/incline-dumbbell-press.webm', 'video/webm', '', 2),
  ('incline-dumbbell-press', 'image', '/media/exercises/incline-dumbbell-press-start.webp', 'image/webp', 'Start position', 3),
  ('incline-dumbbell-press', 'image', '/media/exercises/incline-dumbbell-press-end.webp', 'image/webp', 'Working position', 4),
  ('chest-dip', 'thumbnail', '/media/exercises/chest-dip.webp', 'image/webp', '', 0),
  ('chest-dip', 'video', '/media/exercises/chest-dip.mp4', 'video/mp4', '', 1),
  ('chest-dip', 'video', '/media/exercises/chest-dip.webm', 'video/webm', '', 2),
  ('chest-dip', 'image', '/media/exercises/chest-dip-start.webp', 'image/webp', 'Start position', 3),
  ('chest-dip', 'image', '/media/exercises/chest-dip-end.webp', 'image/webp', 'Working position', 4),
  ('standing-cable-fly', 'thumbnail', '/media/exercises/standing-cable-fly.webp', 'image/webp', '', 0),
  ('standing-cable-fly', 'video', '/media/exercises/standing-cable-fly.mp4', 'video/mp4', '', 1),
  ('standing-cable-fly', 'video', '/media/exercises/standing-cable-fly.webm', 'video/webm', '', 2),
  ('standing-cable-fly', 'image', '/media/exercises/standing-cable-fly-start.webp', 'image/webp', 'Start position', 3),
  ('standing-cable-fly', 'image', '/media/exercises/standing-cable-fly-end.webp', 'image/webp', 'Working position', 4),
  ('barbell-deadlift', 'thumbnail', '/media/exercises/barbell-deadlift.webp', 'image/webp', '', 0),
  ('barbell-deadlift', 'video', '/media/exercises/barbell-deadlift.mp4', 'video/mp4', '', 1),
  ('barbell-deadlift', 'video', '/media/exercises/barbell-deadlift.webm', 'video/webm', '', 2),
  ('barbell-deadlift', 'image', '/media/exercises/barbell-deadlift-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-deadlift', 'image', '/media/exercises/barbell-deadlift-end.webp', 'image/webp', 'Working position', 4),
  ('bent-over-row', 'thumbnail', '/media/exercises/bent-over-row.webp', 'image/webp', '', 0),
  ('bent-over-row', 'video', '/media/exercises/bent-over-row.mp4', 'video/mp4', '', 1),
  ('bent-over-row', 'video', '/media/exercises/bent-over-row.webm', 'video/webm', '', 2),
  ('bent-over-row', 'image', '/media/exercises/bent-over-row-start.webp', 'image/webp', 'Start position', 3),
  ('bent-over-row', 'image', '/media/exercises/bent-over-row-end.webp', 'image/webp', 'Working position', 4),
  ('pull-up', 'thumbnail', '/media/exercises/pull-up.webp', 'image/webp', '', 0),
  ('pull-up', 'video', '/media/exercises/pull-up.mp4', 'video/mp4', '', 1),
  ('pull-up', 'video', '/media/exercises/pull-up.webm', 'video/webm', '', 2),
  ('pull-up', 'image', '/media/exercises/pull-up-start.webp', 'image/webp', 'Start position', 3),
  ('pull-up', 'image', '/media/exercises/pull-up-end.webp', 'image/webp', 'Working position', 4),
  ('lat-pulldown', 'thumbnail', '/media/exercises/lat-pulldown.webp', 'image/webp', '', 0),
  ('lat-pulldown', 'video', '/media/exercises/lat-pulldown.mp4', 'video/mp4', '', 1),
  ('lat-pulldown', 'video', '/media/exercises/lat-pulldown.webm', 'video/webm', '', 2),
  ('lat-pulldown', 'image', '/media/exercises/lat-pulldown-start.webp', 'image/webp', 'Start position', 3),
  ('lat-pulldown', 'image', '/media/exercises/lat-pulldown-end.webp', 'image/webp', 'Working position', 4),
  ('seated-cable-row', 'thumbnail', '/media/exercises/seated-cable-row.webp', 'image/webp', '', 0),
  ('seated-cable-row', 'video', '/media/exercises/seated-cable-row.mp4', 'video/mp4', '', 1),
  ('seated-cable-row', 'video', '/media/exercises/seated-cable-row.webm', 'video/webm', '', 2),
  ('seated-cable-row', 'image', '/media/exercises/seated-cable-row-start.webp', 'image/webp', 'Start position', 3),
  ('seated-cable-row', 'image', '/media/exercises/seated-cable-row-end.webp', 'image/webp', 'Working position', 4),
  ('one-arm-dumbbell-row', 'thumbnail', '/media/exercises/one-arm-dumbbell-row.webp', 'image/webp', '', 0),
  ('one-arm-dumbbell-row', 'video', '/media/exercises/one-arm-dumbbell-row.mp4', 'video/mp4', '', 1),
  ('one-arm-dumbbell-row', 'video', '/media/exercises/one-arm-dumbbell-row.webm', 'video/webm', '', 2),
  ('one-arm-dumbbell-row', 'image', '/media/exercises/one-arm-dumbbell-row-start.webp', 'image/webp', 'Start position', 3),
  ('one-arm-dumbbell-row', 'image', '/media/exercises/one-arm-dumbbell-row-end.webp', 'image/webp', 'Working position', 4),
  ('overhead-press', 'thumbnail', '/media/exercises/overhead-press.webp', 'image/webp', '', 0),
  ('overhead-press', 'video', '/media/exercises/overhead-press.mp4', 'video/mp4', '', 1),
  ('overhead-press', 'video', '/media/exercises/overhead-press.webm', 'video/webm', '', 2),
  ('overhead-press', 'image', '/media/exercises/overhead-press-start.webp', 'image/webp', 'Start position', 3),
  ('overhead-press', 'image', '/media/exercises/overhead-press-end.webp', 'image/webp', 'Working position', 4),
  ('lateral-raise', 'thumbnail', '/media/exercises/lateral-raise.webp', 'image/webp', '', 0),
  ('lateral-raise', 'video', '/media/exercises/lateral-raise.mp4', 'video/mp4', '', 1),
  ('lateral-raise', 'video', '/media/exercises/lateral-raise.webm', 'video/webm', '', 2),
  ('lateral-raise', 'image', '/media/exercises/lateral-raise-start.webp', 'image/webp', 'Start position', 3),
  ('lateral-raise', 'image', '/media/exercises/lateral-raise-end.webp', 'image/webp', 'Working position', 4),
  ('front-raise', 'thumbnail', '/media/exercises/front-raise.webp', 'image/webp', '', 0),
  ('front-raise', 'video', '/media/exercises/front-raise.mp4', 'video/mp4', '', 1),
  ('front-raise', 'video', '/media/exercises/front-raise.webm', 'video/webm', '', 2),
  ('front-raise', 'image', '/media/exercises/front-raise-start.webp', 'image/webp', 'Start position', 3),
  ('front-raise', 'image', '/media/exercises/front-raise-end.webp', 'image/webp', 'Working position', 4),
  ('pike-push-up', 'thumbnail', '/media/exercises/pike-push-up.webp', 'image/webp', '', 0),
  ('pike-push-up', 'video', '/media/exercises/pike-push-up.mp4', 'video/mp4', '', 1),
  ('pike-push-up', 'video', '/media/exercises/pike-push-up.webm', 'video/webm', '', 2),
  ('pike-push-up', 'image', '/media/exercises/pike-push-up-start.webp', 'image/webp', 'Start position', 3),
  ('pike-push-up', 'image', '/media/exercises/pike-push-up-end.webp', 'image/webp', 'Working position', 4),
  ('face-pull', 'thumbnail', '/media/exercises/face-pull.webp', 'image/webp', '', 0),
  ('face-pull', 'video', '/media/exercises/face-pull.mp4', 'video/mp4', '', 1),
  ('face-pull', 'video', '/media/exercises/face-pull.webm', 'video/webm', '', 2),
  ('face-pull', 'image', '/media/exercises/face-pull-start.webp', 'image/webp', 'Start position', 3),
  ('face-pull', 'image', '/media/exercises/face-pull-end.webp', 'image/webp', 'Working position', 4),
  ('barbell-curl', 'thumbnail', '/media/exercises/barbell-curl.webp', 'image/webp', '', 0),
  ('barbell-curl', 'video', '/media/exercises/barbell-curl.mp4', 'video/mp4', '', 1),
  ('barbell-curl', 'video', '/media/exercises/barbell-curl.webm', 'video/webm', '', 2),
  ('barbell-curl', 'image', '/media/exercises/barbell-curl-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-curl', 'image', '/media/exercises/barbell-curl-end.webp', 'image/webp', 'Working position', 4),
  ('hammer-curl', 'thumbnail', '/media/exercises/hammer-curl.webp', 'image/webp', '', 0),
  ('hammer-curl', 'video', '/media/exercises/hammer-curl.mp4', 'video/mp4', '', 1),
  ('hammer-curl', 'video', '/media/exercises/hammer-curl.webm', 'video/webm', '', 2),
  ('hammer-curl', 'image', '/media/exercises/hammer-curl-start.webp', 'image/webp', 'Start position', 3),
  ('hammer-curl', 'image', '/media/exercises/hammer-curl-end.webp', 'image/webp', 'Working position', 4),
  ('chin-up', 'thumbnail', '/media/exercises/chin-up.webp', 'image/webp', '', 0),
  ('chin-up', 'video', '/media/exercises/chin-up.mp4', 'video/mp4', '', 1),
  ('chin-up', 'video', '/media/exercises/chin-up.webm', 'video/webm', '', 2),
  ('chin-up', 'image', '/media/exercises/chin-up-start.webp', 'image/webp', 'Start position', 3),
  ('chin-up', 'image', '/media/exercises/chin-up-end.webp', 'image/webp', 'Working position', 4),
  ('cable-curl', 'thumbnail', '/media/exercises/cable-curl.webp', 'image/webp', '', 0),
  ('cable-curl', 'video', '/media/exercises/cable-curl.mp4', 'video/mp4', '', 1),
  ('cable-curl', 'video', '/media/exercises/cable-curl.webm', 'video/webm', '', 2),
  ('cable-curl', 'image', '/media/exercises/cable-curl-start.webp', 'image/webp', 'Start position', 3),
  ('cable-curl', 'image', '/media/exercises/cable-curl-end.webp', 'image/webp', 'Working position', 4),
  ('incline-dumbbell-curl', 'thumbnail', '/media/exercises/incline-dumbbell-curl.webp', 'image/webp', '', 0),
  ('incline-dumbbell-curl', 'video', '/media/exercises/incline-dumbbell-curl.mp4', 'video/mp4', '', 1),
  ('incline-dumbbell-curl', 'video', '/media/exercises/incline-dumbbell-curl.webm', 'video/webm', '', 2),
  ('incline-dumbbell-curl', 'image', '/media/exercises/incline-dumbbell-curl-start.webp', 'image/webp', 'Start position', 3),
  ('incline-dumbbell-curl', 'image', '/media/exercises/incline-dumbbell-curl-end.webp', 'image/webp', 'Working position', 4),
  ('triceps-pushdown', 'thumbnail', '/media/exercises/triceps-pushdown.webp', 'image/webp', '', 0),
  ('triceps-pushdown', 'video', '/media/exercises/triceps-pushdown.mp4', 'video/mp4', '', 1),
  ('triceps-pushdown', 'video', '/media/exercises/triceps-pushdown.webm', 'video/webm', '', 2),
  ('triceps-pushdown', 'image', '/media/exercises/triceps-pushdown-start.webp', 'image/webp', 'Start position', 3),
  ('triceps-pushdown', 'image', '/media/exercises/triceps-pushdown-end.webp', 'image/webp', 'Working position', 4),
  ('overhead-triceps-extension', 'thumbnail', '/media/exercises/overhead-triceps-extension.webp', 'image/webp', '', 0),
  ('overhead-triceps-extension', 'video', '/media/exercises/overhead-triceps-extension.mp4', 'video/mp4', '', 1),
  ('overhead-triceps-extension', 'video', '/media/exercises/overhead-triceps-extension.webm', 'video/webm', '', 2),
  ('overhead-triceps-extension', 'image', '/media/exercises/overhead-triceps-extension-start.webp', 'image/webp', 'Start position', 3),
  ('overhead-triceps-extension', 'image', '/media/exercises/overhead-triceps-extension-end.webp', 'image/webp', 'Working position', 4),
  ('skull-crusher', 'thumbnail', '/media/exercises/skull-crusher.webp', 'image/webp', '', 0),
  ('skull-crusher', 'video', '/media/exercises/skull-crusher.mp4', 'video/mp4', '', 1),
  ('skull-crusher', 'video', '/media/exercises/skull-crusher.webm', 'video/webm', '', 2),
  ('skull-crusher', 'image', '/media/exercises/skull-crusher-start.webp', 'image/webp', 'Start position', 3),
  ('skull-crusher', 'image', '/media/exercises/skull-crusher-end.webp', 'image/webp', 'Working position', 4),
  ('bench-dip', 'thumbnail', '/media/exercises/bench-dip.webp', 'image/webp', '', 0),
  ('bench-dip', 'video', '/media/exercises/bench-dip.mp4', 'video/mp4', '', 1),
  ('bench-dip', 'video', '/media/exercises/bench-dip.webm', 'video/webm', '', 2),
  ('bench-dip', 'image', '/media/exercises/bench-dip-start.webp', 'image/webp', 'Start position', 3),
  ('bench-dip', 'image', '/media/exercises/bench-dip-end.webp', 'image/webp', 'Working position', 4),
  ('close-grip-push-up', 'thumbnail', '/media/exercises/close-grip-push-up.webp', 'image/webp', '', 0),
  ('close-grip-push-up', 'video', '/media/exercises/close-grip-push-up.mp4', 'video/mp4', '', 1),
  ('close-grip-push-up', 'video', '/media/exercises/close-grip-push-up.webm', 'video/webm', '', 2),
  ('close-grip-push-up', 'image', '/media/exercises/close-grip-push-up-start.webp', 'image/webp', 'Start position', 3),
  ('close-grip-push-up', 'image', '/media/exercises/close-grip-push-up-end.webp', 'image/webp', 'Working position', 4),
  ('barbell-back-squat', 'thumbnail', '/media/exercises/barbell-back-squat.webp', 'image/webp', '', 0),
  ('barbell-back-squat', 'video', '/media/exercises/barbell-back-squat.mp4', 'video/mp4', '', 1),
  ('barbell-back-squat', 'video', '/media/exercises/barbell-back-squat.webm', 'video/webm', '', 2),
  ('barbell-back-squat', 'image', '/media/exercises/barbell-back-squat-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-back-squat', 'image', '/media/exercises/barbell-back-squat-end.webp', 'image/webp', 'Working position', 4),
  ('goblet-squat', 'thumbnail', '/media/exercises/goblet-squat.webp', 'image/webp', '', 0),
  ('goblet-squat', 'video', '/media/exercises/goblet-squat.mp4', 'video/mp4', '', 1),
  ('goblet-squat', 'video', '/media/exercises/goblet-squat.webm', 'video/webm', '', 2),
  ('goblet-squat', 'image', '/media/exercises/goblet-squat-start.webp', 'image/webp', 'Start position', 3),
  ('goblet-squat', 'image', '/media/exercises/goblet-squat-end.webp', 'image/webp', 'Working position', 4),
  ('bodyweight-squat', 'thumbnail', '/media/exercises/bodyweight-squat.webp', 'image/webp', '', 0),
  ('bodyweight-squat', 'video', '/media/exercises/bodyweight-squat.mp4', 'video/mp4', '', 1),
  ('bodyweight-squat', 'video', '/media/exercises/bodyweight-squat.webm', 'video/webm', '', 2),
  ('bodyweight-squat', 'image', '/media/exercises/bodyweight-squat-start.webp', 'image/webp', 'Start position', 3),
  ('bodyweight-squat', 'image', '/media/exercises/bodyweight-squat-end.webp', 'image/webp', 'Working position', 4),
  ('reverse-lunge', 'thumbnail', '/media/exercises/reverse-lunge.webp', 'image/webp', '', 0),
  ('reverse-lunge', 'video', '/media/exercises/reverse-lunge.mp4', 'video/mp4', '', 1),
  ('reverse-lunge', 'video', '/media/exercises/reverse-lunge.webm', 'video/webm', '', 2),
  ('reverse-lunge', 'image', '/media/exercises/reverse-lunge-start.webp', 'image/webp', 'Start position', 3),
  ('reverse-lunge', 'image', '/media/exercises/reverse-lunge-end.webp', 'image/webp', 'Working position', 4),
  ('romanian-deadlift', 'thumbnail', '/media/exercises/romanian-deadlift.webp', 'image/webp', '', 0),
  ('romanian-deadlift', 'video', '/media/exercises/romanian-deadlift.mp4', 'video/mp4', '', 1),
  ('romanian-deadlift', 'video', '/media/exercises/romanian-deadlift.webm', 'video/webm', '', 2),
  ('romanian-deadlift', 'image', '/media/exercises/romanian-deadlift-start.webp', 'image/webp', 'Start position', 3),
  ('romanian-deadlift', 'image', '/media/exercises/romanian-deadlift-end.webp', 'image/webp', 'Working position', 4),
  ('leg-press', 'thumbnail', '/media/exercises/leg-press.webp', 'image/webp', '', 0),
  ('leg-press', 'video', '/media/exercises/leg-press.mp4', 'video/mp4', '', 1),
  ('leg-press', 'video', '/media/exercises/leg-press.webm', 'video/webm', '', 2),
  ('leg-press', 'image', '/media/exercises/leg-press-start.webp', 'image/webp', 'Start position', 3),
  ('leg-press', 'image', '/media/exercises/leg-press-end.webp', 'image/webp', 'Working position', 4),
  ('leg-extension', 'thumbnail', '/media/exercises/leg-extension.webp', 'image/webp', '', 0),
  ('leg-extension', 'video', '/media/exercises/leg-extension.mp4', 'video/mp4', '', 1),
  ('leg-extension', 'video', '/media/exercises/leg-extension.webm', 'video/webm', '', 2),
  ('leg-extension', 'image', '/media/exercises/leg-extension-start.webp', 'image/webp', 'Start position', 3),
  ('leg-extension', 'image', '/media/exercises/leg-extension-end.webp', 'image/webp', 'Working position', 4),
  ('standing-calf-raise', 'thumbnail', '/media/exercises/standing-calf-raise.webp', 'image/webp', '', 0),
  ('standing-calf-raise', 'video', '/media/exercises/standing-calf-raise.mp4', 'video/mp4', '', 1),
  ('standing-calf-raise', 'video', '/media/exercises/standing-calf-raise.webm', 'video/webm', '', 2),
  ('standing-calf-raise', 'image', '/media/exercises/standing-calf-raise-start.webp', 'image/webp', 'Start position', 3),
  ('standing-calf-raise', 'image', '/media/exercises/standing-calf-raise-end.webp', 'image/webp', 'Working position', 4),
  ('bulgarian-split-squat', 'thumbnail', '/media/exercises/bulgarian-split-squat.webp', 'image/webp', '', 0),
  ('bulgarian-split-squat', 'video', '/media/exercises/bulgarian-split-squat.mp4', 'video/mp4', '', 1),
  ('bulgarian-split-squat', 'video', '/media/exercises/bulgarian-split-squat.webm', 'video/webm', '', 2),
  ('bulgarian-split-squat', 'image', '/media/exercises/bulgarian-split-squat-start.webp', 'image/webp', 'Start position', 3),
  ('bulgarian-split-squat', 'image', '/media/exercises/bulgarian-split-squat-end.webp', 'image/webp', 'Working position', 4),
  ('wall-sit', 'thumbnail', '/media/exercises/wall-sit.webp', 'image/webp', '', 0),
  ('wall-sit', 'video', '/media/exercises/wall-sit.mp4', 'video/mp4', '', 1),
  ('wall-sit', 'video', '/media/exercises/wall-sit.webm', 'video/webm', '', 2),
  ('wall-sit', 'image', '/media/exercises/wall-sit-start.webp', 'image/webp', 'Start position', 3),
  ('wall-sit', 'image', '/media/exercises/wall-sit-end.webp', 'image/webp', 'Working position', 4),
  ('barbell-hip-thrust', 'thumbnail', '/media/exercises/barbell-hip-thrust.webp', 'image/webp', '', 0),
  ('barbell-hip-thrust', 'video', '/media/exercises/barbell-hip-thrust.mp4', 'video/mp4', '', 1),
  ('barbell-hip-thrust', 'video', '/media/exercises/barbell-hip-thrust.webm', 'video/webm', '', 2),
  ('barbell-hip-thrust', 'image', '/media/exercises/barbell-hip-thrust-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-hip-thrust', 'image', '/media/exercises/barbell-hip-thrust-end.webp', 'image/webp', 'Working position', 4),
  ('glute-bridge', 'thumbnail', '/media/exercises/glute-bridge.webp', 'image/webp', '', 0),
  ('glute-bridge', 'video', '/media/exercises/glute-bridge.mp4', 'video/mp4', '', 1),
  ('glute-bridge', 'video', '/media/exercises/glute-bridge.webm', 'video/webm', '', 2),
  ('glute-bridge', 'image', '/media/exercises/glute-bridge-start.webp', 'image/webp', 'Start position', 3),
  ('glute-bridge', 'image', '/media/exercises/glute-bridge-end.webp', 'image/webp', 'Working position', 4),
  ('donkey-kick', 'thumbnail', '/media/exercises/donkey-kick.webp', 'image/webp', '', 0),
  ('donkey-kick', 'video', '/media/exercises/donkey-kick.mp4', 'video/mp4', '', 1),
  ('donkey-kick', 'video', '/media/exercises/donkey-kick.webm', 'video/webm', '', 2),
  ('donkey-kick', 'image', '/media/exercises/donkey-kick-start.webp', 'image/webp', 'Start position', 3),
  ('donkey-kick', 'image', '/media/exercises/donkey-kick-end.webp', 'image/webp', 'Working position', 4),
  ('dumbbell-step-up', 'thumbnail', '/media/exercises/dumbbell-step-up.webp', 'image/webp', '', 0),
  ('dumbbell-step-up', 'video', '/media/exercises/dumbbell-step-up.mp4', 'video/mp4', '', 1),
  ('dumbbell-step-up', 'video', '/media/exercises/dumbbell-step-up.webm', 'video/webm', '', 2),
  ('dumbbell-step-up', 'image', '/media/exercises/dumbbell-step-up-start.webp', 'image/webp', 'Start position', 3),
  ('dumbbell-step-up', 'image', '/media/exercises/dumbbell-step-up-end.webp', 'image/webp', 'Working position', 4),
  ('plank', 'thumbnail', '/media/exercises/plank.webp', 'image/webp', '', 0),
  ('plank', 'video', '/media/exercises/plank.mp4', 'video/mp4', '', 1),
  ('plank', 'video', '/media/exercises/plank.webm', 'video/webm', '', 2),
  ('plank', 'image', '/media/exercises/plank-start.webp', 'image/webp', 'Start position', 3),
  ('plank', 'image', '/media/exercises/plank-end.webp', 'image/webp', 'Working position', 4),
  ('crunch', 'thumbnail', '/media/exercises/crunch.webp', 'image/webp', '', 0),
  ('crunch', 'video', '/media/exercises/crunch.mp4', 'video/mp4', '', 1),
  ('crunch', 'video', '/media/exercises/crunch.webm', 'video/webm', '', 2),
  ('crunch', 'image', '/media/exercises/crunch-start.webp', 'image/webp', 'Start position', 3),
  ('crunch', 'image', '/media/exercises/crunch-end.webp', 'image/webp', 'Working position', 4),
  ('hanging-leg-raise', 'thumbnail', '/media/exercises/hanging-leg-raise.webp', 'image/webp', '', 0),
  ('hanging-leg-raise', 'video', '/media/exercises/hanging-leg-raise.mp4', 'video/mp4', '', 1),
  ('hanging-leg-raise', 'video', '/media/exercises/hanging-leg-raise.webm', 'video/webm', '', 2),
  ('hanging-leg-raise', 'image', '/media/exercises/hanging-leg-raise-start.webp', 'image/webp', 'Start position', 3),
  ('hanging-leg-raise', 'image', '/media/exercises/hanging-leg-raise-end.webp', 'image/webp', 'Working position', 4),
  ('dead-bug', 'thumbnail', '/media/exercises/dead-bug.webp', 'image/webp', '', 0),
  ('dead-bug', 'video', '/media/exercises/dead-bug.mp4', 'video/mp4', '', 1),
  ('dead-bug', 'video', '/media/exercises/dead-bug.webm', 'video/webm', '', 2),
  ('dead-bug', 'image', '/media/exercises/dead-bug-start.webp', 'image/webp', 'Start position', 3),
  ('dead-bug', 'image', '/media/exercises/dead-bug-end.webp', 'image/webp', 'Working position', 4),
  ('lying-leg-raise', 'thumbnail', '/media/exercises/lying-leg-raise.webp', 'image/webp', '', 0),
  ('lying-leg-raise', 'video', '/media/exercises/lying-leg-raise.mp4', 'video/mp4', '', 1),
  ('lying-leg-raise', 'video', '/media/exercises/lying-leg-raise.webm', 'video/webm', '', 2),
  ('lying-leg-raise', 'image', '/media/exercises/lying-leg-raise-start.webp', 'image/webp', 'Start position', 3),
  ('lying-leg-raise', 'image', '/media/exercises/lying-leg-raise-end.webp', 'image/webp', 'Working position', 4),
  ('burpee', 'thumbnail', '/media/exercises/burpee.webp', 'image/webp', '', 0),
  ('burpee', 'video', '/media/exercises/burpee.mp4', 'video/mp4', '', 1),
  ('burpee', 'video', '/media/exercises/burpee.webm', 'video/webm', '', 2),
  ('burpee', 'image', '/media/exercises/burpee-start.webp', 'image/webp', 'Start position', 3),
  ('burpee', 'image', '/media/exercises/burpee-end.webp', 'image/webp', 'Working position', 4),
  ('kettlebell-swing', 'thumbnail', '/media/exercises/kettlebell-swing.webp', 'image/webp', '', 0),
  ('kettlebell-swing', 'video', '/media/exercises/kettlebell-swing.mp4', 'video/mp4', '', 1),
  ('kettlebell-swing', 'video', '/media/exercises/kettlebell-swing.webm', 'video/webm', '', 2),
  ('kettlebell-swing', 'image', '/media/exercises/kettlebell-swing-start.webp', 'image/webp', 'Start position', 3),
  ('kettlebell-swing', 'image', '/media/exercises/kettlebell-swing-end.webp', 'image/webp', 'Working position', 4),
  ('barbell-thruster', 'thumbnail', '/media/exercises/barbell-thruster.webp', 'image/webp', '', 0),
  ('barbell-thruster', 'video', '/media/exercises/barbell-thruster.mp4', 'video/mp4', '', 1),
  ('barbell-thruster', 'video', '/media/exercises/barbell-thruster.webm', 'video/webm', '', 2),
  ('barbell-thruster', 'image', '/media/exercises/barbell-thruster-start.webp', 'image/webp', 'Start position', 3),
  ('barbell-thruster', 'image', '/media/exercises/barbell-thruster-end.webp', 'image/webp', 'Working position', 4),
  ('farmers-carry', 'thumbnail', '/media/exercises/farmers-carry.webp', 'image/webp', '', 0),
  ('farmers-carry', 'video', '/media/exercises/farmers-carry.mp4', 'video/mp4', '', 1),
  ('farmers-carry', 'video', '/media/exercises/farmers-carry.webm', 'video/webm', '', 2),
  ('farmers-carry', 'image', '/media/exercises/farmers-carry-start.webp', 'image/webp', 'Start position', 3),
  ('farmers-carry', 'image', '/media/exercises/farmers-carry-end.webp', 'image/webp', 'Working position', 4),
  ('jumping-jack', 'thumbnail', '/media/exercises/jumping-jack.webp', 'image/webp', '', 0),
  ('jumping-jack', 'video', '/media/exercises/jumping-jack.mp4', 'video/mp4', '', 1),
  ('jumping-jack', 'video', '/media/exercises/jumping-jack.webm', 'video/webm', '', 2),
  ('jumping-jack', 'image', '/media/exercises/jumping-jack-start.webp', 'image/webp', 'Start position', 3),
  ('jumping-jack', 'image', '/media/exercises/jumping-jack-end.webp', 'image/webp', 'Working position', 4),
  ('high-knees', 'thumbnail', '/media/exercises/high-knees.webp', 'image/webp', '', 0),
  ('high-knees', 'video', '/media/exercises/high-knees.mp4', 'video/mp4', '', 1),
  ('high-knees', 'video', '/media/exercises/high-knees.webm', 'video/webm', '', 2),
  ('high-knees', 'image', '/media/exercises/high-knees-start.webp', 'image/webp', 'Start position', 3),
  ('high-knees', 'image', '/media/exercises/high-knees-end.webp', 'image/webp', 'Working position', 4),
  ('mountain-climber', 'thumbnail', '/media/exercises/mountain-climber.webp', 'image/webp', '', 0),
  ('mountain-climber', 'video', '/media/exercises/mountain-climber.mp4', 'video/mp4', '', 1),
  ('mountain-climber', 'video', '/media/exercises/mountain-climber.webm', 'video/webm', '', 2),
  ('mountain-climber', 'image', '/media/exercises/mountain-climber-start.webp', 'image/webp', 'Start position', 3),
  ('mountain-climber', 'image', '/media/exercises/mountain-climber-end.webp', 'image/webp', 'Working position', 4),
  ('treadmill-run', 'thumbnail', '/media/exercises/treadmill-run.webp', 'image/webp', '', 0),
  ('treadmill-run', 'video', '/media/exercises/treadmill-run.mp4', 'video/mp4', '', 1),
  ('treadmill-run', 'video', '/media/exercises/treadmill-run.webm', 'video/webm', '', 2),
  ('treadmill-run', 'image', '/media/exercises/treadmill-run-start.webp', 'image/webp', 'Start position', 3),
  ('treadmill-run', 'image', '/media/exercises/treadmill-run-end.webp', 'image/webp', 'Working position', 4),
  ('jump-rope', 'thumbnail', '/media/exercises/jump-rope.webp', 'image/webp', '', 0),
  ('jump-rope', 'video', '/media/exercises/jump-rope.mp4', 'video/mp4', '', 1),
  ('jump-rope', 'video', '/media/exercises/jump-rope.webm', 'video/webm', '', 2),
  ('jump-rope', 'image', '/media/exercises/jump-rope-start.webp', 'image/webp', 'Start position', 3),
  ('jump-rope', 'image', '/media/exercises/jump-rope-end.webp', 'image/webp', 'Working position', 4),
  ('stationary-bike', 'thumbnail', '/media/exercises/stationary-bike.webp', 'image/webp', '', 0),
  ('stationary-bike', 'video', '/media/exercises/stationary-bike.mp4', 'video/mp4', '', 1),
  ('stationary-bike', 'video', '/media/exercises/stationary-bike.webm', 'video/webm', '', 2),
  ('stationary-bike', 'image', '/media/exercises/stationary-bike-start.webp', 'image/webp', 'Start position', 3),
  ('stationary-bike', 'image', '/media/exercises/stationary-bike-end.webp', 'image/webp', 'Working position', 4),
  ('rowing-machine', 'thumbnail', '/media/exercises/rowing-machine.webp', 'image/webp', '', 0),
  ('rowing-machine', 'video', '/media/exercises/rowing-machine.mp4', 'video/mp4', '', 1),
  ('rowing-machine', 'video', '/media/exercises/rowing-machine.webm', 'video/webm', '', 2),
  ('rowing-machine', 'image', '/media/exercises/rowing-machine-start.webp', 'image/webp', 'Start position', 3),
  ('rowing-machine', 'image', '/media/exercises/rowing-machine-end.webp', 'image/webp', 'Working position', 4)
) m (slug, kind, path, mime, label, sort) join public.exercises e on e.slug = m.slug
where not exists (select 1 from public.exercise_media x where x.exercise_id = e.id);

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('beginner-full-body', 'Beginner full body', 'Learn the main lifts and build a base', 'Three full-body sessions a week with a day off between each. Add a little weight whenever you reach the top of the rep range on every set.', array['general_fitness', 'build_muscle', 'recomposition']::public.goal_type[], 'beginner', 'gym', array['Bench', 'Cable machine', 'Dumbbells', 'Machine']::text[], 8, 3, '/media/programs/beginner-full-body.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Full body A'), (pid, 1, 'Full body B'), (pid, 2, 'Full body C');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'goblet-squat', 0, 3, 10, 12, null::int, 75),
    (0, 'lat-pulldown', 1, 3, 10, 12, null::int, 75),
    (0, 'incline-push-up', 2, 3, 10, 15, null::int, 60),
    (0, 'seated-cable-row', 3, 3, 10, 12, null::int, 75),
    (0, 'plank', 4, 3, null::int, null::int, 30, 45),
    (1, 'leg-press', 0, 3, 10, 12, null::int, 90),
    (1, 'push-up', 1, 3, 6, 12, null::int, 75),
    (1, 'one-arm-dumbbell-row', 2, 3, 10, 12, null::int, 60),
    (1, 'lateral-raise', 3, 2, 12, 15, null::int, 60),
    (1, 'dead-bug', 4, 3, 8, 10, null::int, 45),
    (2, 'reverse-lunge', 0, 3, 8, 10, null::int, 75),
    (2, 'lat-pulldown', 1, 3, 10, 12, null::int, 75),
    (2, 'glute-bridge', 2, 3, 12, 15, null::int, 45),
    (2, 'hammer-curl', 3, 2, 10, 12, null::int, 60),
    (2, 'triceps-pushdown', 4, 2, 12, 15, null::int, 60)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('muscle-building', 'Muscle building', 'Add lean muscle with moderate weights and steady volume', 'Four days built around one big lift and focused accessory work. Finish most sets with one to three reps left in the tank.', array['build_muscle', 'gain_weight']::public.goal_type[], 'intermediate', 'gym', array['Barbell', 'Bench', 'Cable machine', 'Dumbbells', 'Machine']::text[], 10, 4, '/media/programs/muscle-building.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Chest and triceps'), (pid, 1, 'Back and biceps'), (pid, 2, 'Legs and glutes'), (pid, 3, 'Shoulders and arms');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'barbell-bench-press', 0, 4, 6, 10, null::int, 120),
    (0, 'incline-dumbbell-press', 1, 3, 8, 12, null::int, 90),
    (0, 'standing-cable-fly', 2, 3, 12, 15, null::int, 60),
    (0, 'triceps-pushdown', 3, 3, 10, 12, null::int, 60),
    (0, 'overhead-triceps-extension', 4, 3, 10, 12, null::int, 60),
    (1, 'bent-over-row', 0, 4, 8, 10, null::int, 90),
    (1, 'lat-pulldown', 1, 3, 10, 12, null::int, 75),
    (1, 'seated-cable-row', 2, 3, 10, 12, null::int, 75),
    (1, 'barbell-curl', 3, 3, 8, 12, null::int, 75),
    (1, 'hammer-curl', 4, 3, 10, 12, null::int, 60),
    (2, 'barbell-back-squat', 0, 4, 6, 10, null::int, 150),
    (2, 'romanian-deadlift', 1, 3, 8, 10, null::int, 120),
    (2, 'leg-extension', 2, 3, 12, 15, null::int, 60),
    (2, 'barbell-hip-thrust', 3, 3, 8, 12, null::int, 90),
    (2, 'standing-calf-raise', 4, 4, 12, 15, null::int, 45),
    (3, 'overhead-press', 0, 4, 6, 10, null::int, 120),
    (3, 'lateral-raise', 1, 4, 12, 15, null::int, 60),
    (3, 'face-pull', 2, 3, 12, 15, null::int, 60),
    (3, 'incline-dumbbell-curl', 3, 3, 8, 12, null::int, 75),
    (3, 'skull-crusher', 4, 3, 8, 12, null::int, 75)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('weight-loss', 'Weight loss', 'Burn energy while keeping muscle', 'Strength work keeps the muscle you have; short conditioning finishers raise your weekly activity. Pair it with a moderate calorie deficit.', array['lose_weight', 'recomposition']::public.goal_type[], 'beginner', 'gym', array['Cable machine', 'Dumbbells', 'Rowing machine', 'Stationary bike', 'Treadmill']::text[], 8, 4, '/media/programs/weight-loss.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Strength and row'), (pid, 1, 'Conditioning'), (pid, 2, 'Strength and intervals'), (pid, 3, 'Steady cardio');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'goblet-squat', 0, 3, 12, 15, null::int, 60),
    (0, 'push-up', 1, 3, 8, 12, null::int, 60),
    (0, 'seated-cable-row', 2, 3, 12, 15, null::int, 60),
    (0, 'plank', 3, 3, null::int, null::int, 30, 45),
    (0, 'rowing-machine', 4, 1, null::int, null::int, 600, 60),
    (1, 'stationary-bike', 0, 1, null::int, null::int, 1200, 60),
    (1, 'glute-bridge', 1, 3, 15, 20, null::int, 45),
    (1, 'mountain-climber', 2, 4, null::int, null::int, 20, 40),
    (1, 'dead-bug', 3, 3, 8, 12, null::int, 45),
    (2, 'reverse-lunge', 0, 3, 10, 12, null::int, 60),
    (2, 'lat-pulldown', 1, 3, 12, 15, null::int, 60),
    (2, 'dumbbell-step-up', 2, 3, 10, 12, null::int, 60),
    (2, 'lateral-raise', 3, 2, 12, 15, null::int, 45),
    (2, 'jumping-jack', 4, 4, null::int, null::int, 30, 30),
    (3, 'treadmill-run', 0, 1, null::int, null::int, 1500, 60),
    (3, 'crunch', 1, 3, 12, 20, null::int, 45),
    (3, 'wall-sit', 2, 3, null::int, null::int, 30, 45)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('push-pull-legs', 'Push pull legs', 'High weekly volume, organized by movement', 'Six sessions a week that repeat push, pull and legs twice. The first round is heavier, the second uses higher reps.', array['build_muscle', 'gain_weight']::public.goal_type[], 'intermediate', 'gym', array['Barbell', 'Bench', 'Cable machine', 'Dumbbells', 'Machine', 'Pull-up bar']::text[], 12, 6, '/media/programs/push-pull-legs.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Push, heavy'), (pid, 1, 'Pull, heavy'), (pid, 2, 'Legs, heavy'), (pid, 3, 'Push, volume'), (pid, 4, 'Pull, volume'), (pid, 5, 'Legs, volume');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'barbell-bench-press', 0, 4, 5, 8, null::int, 150),
    (0, 'overhead-press', 1, 3, 6, 8, null::int, 120),
    (0, 'incline-dumbbell-press', 2, 3, 8, 10, null::int, 90),
    (0, 'triceps-pushdown', 3, 3, 10, 12, null::int, 60),
    (1, 'barbell-deadlift', 0, 3, 4, 6, null::int, 180),
    (1, 'pull-up', 1, 4, 5, 8, null::int, 120),
    (1, 'bent-over-row', 2, 3, 8, 10, null::int, 90),
    (1, 'barbell-curl', 3, 3, 8, 10, null::int, 75),
    (2, 'barbell-back-squat', 0, 4, 5, 8, null::int, 150),
    (2, 'romanian-deadlift', 1, 3, 8, 10, null::int, 120),
    (2, 'leg-press', 2, 3, 10, 12, null::int, 90),
    (2, 'standing-calf-raise', 3, 4, 10, 15, null::int, 45),
    (3, 'incline-dumbbell-press', 0, 4, 10, 12, null::int, 75),
    (3, 'standing-cable-fly', 1, 3, 12, 15, null::int, 60),
    (3, 'lateral-raise', 2, 4, 12, 15, null::int, 60),
    (3, 'overhead-triceps-extension', 3, 3, 12, 15, null::int, 60),
    (4, 'lat-pulldown', 0, 4, 10, 12, null::int, 75),
    (4, 'seated-cable-row', 1, 3, 12, 15, null::int, 60),
    (4, 'face-pull', 2, 3, 15, 20, null::int, 60),
    (4, 'incline-dumbbell-curl', 3, 3, 10, 12, null::int, 60),
    (5, 'bulgarian-split-squat', 0, 3, 8, 12, null::int, 90),
    (5, 'barbell-hip-thrust', 1, 4, 10, 12, null::int, 90),
    (5, 'leg-extension', 2, 3, 12, 15, null::int, 60),
    (5, 'hanging-leg-raise', 3, 3, 8, 12, null::int, 75)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('upper-lower-split', 'Upper / lower split', 'Balance strength and size in four days', 'Two upper and two lower sessions, so every muscle is trained twice a week with room to recover.', array['build_muscle', 'recomposition', 'general_fitness']::public.goal_type[], 'intermediate', 'gym', array['Barbell', 'Bench', 'Cable machine', 'Dumbbells', 'Machine']::text[], 10, 4, '/media/programs/upper-lower-split.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Upper A'), (pid, 1, 'Lower A'), (pid, 2, 'Upper B'), (pid, 3, 'Lower B');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'barbell-bench-press', 0, 4, 6, 8, null::int, 120),
    (0, 'bent-over-row', 1, 4, 6, 10, null::int, 120),
    (0, 'overhead-press', 2, 3, 8, 10, null::int, 90),
    (0, 'lat-pulldown', 3, 3, 10, 12, null::int, 75),
    (0, 'hammer-curl', 4, 2, 10, 12, null::int, 60),
    (1, 'barbell-back-squat', 0, 4, 6, 8, null::int, 150),
    (1, 'romanian-deadlift', 1, 3, 8, 10, null::int, 120),
    (1, 'reverse-lunge', 2, 3, 10, 12, null::int, 75),
    (1, 'plank', 3, 3, null::int, null::int, 45, 45),
    (2, 'incline-dumbbell-press', 0, 4, 8, 12, null::int, 90),
    (2, 'seated-cable-row', 1, 4, 10, 12, null::int, 75),
    (2, 'lateral-raise', 2, 3, 12, 15, null::int, 60),
    (2, 'face-pull', 3, 3, 12, 15, null::int, 60),
    (2, 'triceps-pushdown', 4, 3, 10, 12, null::int, 60),
    (3, 'leg-press', 0, 4, 10, 12, null::int, 90),
    (3, 'barbell-hip-thrust', 1, 4, 8, 12, null::int, 90),
    (3, 'leg-extension', 2, 3, 12, 15, null::int, 60),
    (3, 'standing-calf-raise', 3, 4, 12, 15, null::int, 45),
    (3, 'lying-leg-raise', 4, 3, 10, 15, null::int, 60)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('strength-training', 'Strength training', 'Raise your squat, bench, deadlift and press', 'Low reps, long rests and small weekly weight increases. Keep every rep clean; stop a set when the bar speed drops sharply.', array['build_muscle', 'gain_weight']::public.goal_type[], 'intermediate', 'gym', array['Barbell', 'Bench', 'Cable machine', 'Dumbbells', 'Pull-up bar']::text[], 12, 3, '/media/programs/strength-training.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Squat focus'), (pid, 1, 'Bench focus'), (pid, 2, 'Deadlift focus');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'barbell-back-squat', 0, 5, 5, 5, null::int, 180),
    (0, 'barbell-bench-press', 1, 3, 6, 8, null::int, 120),
    (0, 'bent-over-row', 2, 3, 6, 8, null::int, 120),
    (0, 'plank', 3, 3, null::int, null::int, 45, 60),
    (1, 'barbell-bench-press', 0, 5, 5, 5, null::int, 180),
    (1, 'overhead-press', 1, 3, 6, 8, null::int, 120),
    (1, 'pull-up', 2, 4, 4, 8, null::int, 120),
    (1, 'skull-crusher', 3, 3, 8, 10, null::int, 75),
    (2, 'barbell-deadlift', 0, 5, 3, 5, null::int, 180),
    (2, 'bulgarian-split-squat', 1, 3, 6, 8, null::int, 120),
    (2, 'seated-cable-row', 2, 3, 8, 10, null::int, 90),
    (2, 'farmers-carry', 3, 3, null::int, null::int, 40, 75)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('home-workout', 'Home workout', 'Full-body results with a pair of dumbbells', 'Everything here works in a living room with dumbbells and a sturdy step or chair.', array['general_fitness', 'build_muscle', 'lose_weight', 'recomposition']::public.goal_type[], 'beginner', 'home', array['Dumbbells']::text[], 8, 3, '/media/programs/home-workout.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Lower body and core'), (pid, 1, 'Upper body'), (pid, 2, 'Full-body circuit');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'goblet-squat', 0, 4, 10, 15, null::int, 60),
    (0, 'reverse-lunge', 1, 3, 8, 12, null::int, 60),
    (0, 'glute-bridge', 2, 3, 15, 20, null::int, 45),
    (0, 'standing-calf-raise', 3, 3, 15, 20, null::int, 45),
    (0, 'dead-bug', 4, 3, 8, 12, null::int, 45),
    (1, 'push-up', 0, 4, 6, 15, null::int, 60),
    (1, 'lateral-raise', 1, 3, 12, 15, null::int, 45),
    (1, 'hammer-curl', 2, 3, 10, 12, null::int, 60),
    (1, 'overhead-triceps-extension', 3, 3, 10, 12, null::int, 60),
    (1, 'front-raise', 4, 2, 10, 12, null::int, 60),
    (2, 'dumbbell-step-up', 0, 3, 10, 12, null::int, 45),
    (2, 'incline-push-up', 1, 3, 10, 15, null::int, 45),
    (2, 'farmers-carry', 2, 3, null::int, null::int, 40, 60),
    (2, 'mountain-climber', 3, 3, null::int, null::int, 30, 30),
    (2, 'plank', 4, 3, null::int, null::int, 40, 45)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('no-equipment-workout', 'No equipment workout', 'Get fit anywhere with body weight only', 'Short sessions for a park, hotel room or living room. Slow the lowering phase down when the reps become easy.', array['general_fitness', 'lose_weight', 'endurance']::public.goal_type[], 'beginner', 'outdoor', '{}', 6, 3, '/media/programs/no-equipment-workout.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Strength circuit'), (pid, 1, 'Cardio circuit'), (pid, 2, 'Core and control');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'bodyweight-squat', 0, 4, 15, 20, null::int, 45),
    (0, 'push-up', 1, 4, 6, 15, null::int, 60),
    (0, 'glute-bridge', 2, 3, 15, 20, null::int, 45),
    (0, 'plank', 3, 3, null::int, null::int, 40, 45),
    (1, 'jumping-jack', 0, 4, null::int, null::int, 45, 30),
    (1, 'high-knees', 1, 4, null::int, null::int, 30, 30),
    (1, 'mountain-climber', 2, 4, null::int, null::int, 30, 30),
    (1, 'wall-sit', 3, 3, null::int, null::int, 40, 45),
    (2, 'donkey-kick', 0, 3, 12, 15, null::int, 45),
    (2, 'pike-push-up', 1, 3, 6, 10, null::int, 75),
    (2, 'lying-leg-raise', 2, 3, 8, 15, null::int, 60),
    (2, 'dead-bug', 3, 3, 8, 12, null::int, 45),
    (2, 'burpee', 4, 3, 6, 10, null::int, 75)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('cardio-endurance', 'Cardio and endurance', 'Build a stronger engine week by week', 'Two steady sessions, one interval day and one strength day that supports your joints. Keep the steady days easy enough to talk.', array['endurance', 'general_fitness', 'lose_weight']::public.goal_type[], 'beginner', 'gym', array['Cable machine', 'Dumbbells', 'Jump rope', 'Rowing machine', 'Stationary bike', 'Treadmill']::text[], 8, 4, '/media/programs/cardio-endurance.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Easy run'), (pid, 1, 'Intervals'), (pid, 2, 'Support strength'), (pid, 3, 'Long easy session');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'treadmill-run', 0, 1, null::int, null::int, 1800, 60),
    (0, 'standing-calf-raise', 1, 3, 15, 20, null::int, 45),
    (1, 'jump-rope', 0, 6, null::int, null::int, 60, 60),
    (1, 'high-knees', 1, 4, null::int, null::int, 30, 45),
    (1, 'burpee', 2, 3, 6, 10, null::int, 75),
    (2, 'goblet-squat', 0, 3, 12, 15, null::int, 60),
    (2, 'seated-cable-row', 1, 3, 12, 15, null::int, 60),
    (2, 'glute-bridge', 2, 3, 15, 20, null::int, 45),
    (2, 'plank', 3, 3, null::int, null::int, 45, 45),
    (3, 'stationary-bike', 0, 1, null::int, null::int, 1800, 90),
    (3, 'rowing-machine', 1, 1, null::int, null::int, 600, 60)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

do $$ declare pid uuid; begin
  insert into public.workout_programs (slug, name, objective, description, goals, difficulty, location, equipment, duration_weeks, days_per_week, image_path)
  values ('advanced-training', 'Advanced training', 'Heavy lifts, hard conditioning, five days a week', 'For lifters with at least two years of consistent training. Take a lighter week every fourth week.', array['build_muscle', 'recomposition', 'endurance']::public.goal_type[], 'advanced', 'gym', array['Barbell', 'Bench', 'Dip bars', 'Dumbbells', 'Kettlebell', 'Machine', 'Pull-up bar', 'Rowing machine']::text[], 12, 5, '/media/programs/advanced-training.webp')
  on conflict (slug) do nothing returning id into pid;
  if pid is null then return; end if;
  insert into public.program_days (program_id, day_index, name) values (pid, 0, 'Lower strength'), (pid, 1, 'Upper strength'), (pid, 2, 'Conditioning'), (pid, 3, 'Lower volume'), (pid, 4, 'Upper volume');
  insert into public.program_exercises (day_id, exercise_id, sort, sets, reps_min, reps_max, hold_seconds, rest_seconds)
  select d.id, e.id, v.sort, v.sets, v.lo, v.hi, v.hold, v.rest from (values
    (0, 'barbell-back-squat', 0, 5, 3, 5, null::int, 180),
    (0, 'barbell-deadlift', 1, 3, 3, 5, null::int, 180),
    (0, 'bulgarian-split-squat', 2, 3, 8, 10, null::int, 90),
    (0, 'hanging-leg-raise', 3, 4, 10, 12, null::int, 75),
    (1, 'barbell-bench-press', 0, 5, 3, 5, null::int, 180),
    (1, 'pull-up', 1, 5, 5, 8, null::int, 120),
    (1, 'overhead-press', 2, 4, 5, 6, null::int, 150),
    (1, 'chest-dip', 3, 3, 8, 12, null::int, 90),
    (2, 'kettlebell-swing', 0, 5, 15, 20, null::int, 60),
    (2, 'barbell-thruster', 1, 4, 6, 10, null::int, 120),
    (2, 'burpee', 2, 4, 10, 12, null::int, 60),
    (2, 'rowing-machine', 3, 1, null::int, null::int, 900, 60),
    (3, 'romanian-deadlift', 0, 4, 8, 10, null::int, 120),
    (3, 'barbell-hip-thrust', 1, 4, 8, 12, null::int, 90),
    (3, 'leg-press', 2, 4, 12, 15, null::int, 90),
    (3, 'standing-calf-raise', 3, 5, 12, 15, null::int, 45),
    (4, 'incline-dumbbell-press', 0, 4, 8, 12, null::int, 90),
    (4, 'bent-over-row', 1, 4, 8, 12, null::int, 90),
    (4, 'lateral-raise', 2, 4, 12, 15, null::int, 45),
    (4, 'chin-up', 3, 3, 6, 10, null::int, 120),
    (4, 'skull-crusher', 4, 3, 10, 12, null::int, 60)
  ) v (day, slug, sort, sets, lo, hi, hold, rest) join public.program_days d on d.program_id = pid and d.day_index = v.day join public.exercises e on e.slug = v.slug;
end $$;

insert into public.foods (name, serving, kcal, protein_g, carbs_g, fat_g) values
  ('Oats, dry', '50 g', 190, 6.5, 33, 3.5),
  ('Greek yogurt, plain 2%', '200 g', 146, 20, 8, 4),
  ('Egg, whole', '1 large (50 g)', 72, 6.3, 0.4, 4.8),
  ('Whole wheat bread', '1 slice (40 g)', 100, 5, 17, 1.4),
  ('Banana', '1 medium (118 g)', 105, 1.3, 27, 0.4),
  ('Apple', '1 medium (180 g)', 94, 0.5, 25, 0.3),
  ('Blueberries', '100 g', 57, 0.7, 14.5, 0.3),
  ('Avocado', '1/2 fruit (100 g)', 160, 2, 8.5, 14.7),
  ('Chicken breast, cooked', '150 g', 248, 46.5, 0, 5.4),
  ('Salmon, cooked', '150 g', 309, 33, 0, 18.5),
  ('Tuna in water, drained', '100 g', 116, 26, 0, 0.8),
  ('Lean ground beef 90%, cooked', '120 g', 260, 31, 0, 14),
  ('Tofu, firm', '150 g', 216, 26, 4, 13),
  ('Lentils, cooked', '200 g', 232, 18, 40, 0.8),
  ('Chickpeas, cooked', '150 g', 246, 13.3, 41, 3.9),
  ('White rice, cooked', '200 g', 260, 5.4, 56, 0.6),
  ('Brown rice, cooked', '200 g', 246, 5.5, 51, 2),
  ('Pasta, cooked', '200 g', 316, 11.6, 62, 1.9),
  ('Potato, boiled', '250 g', 218, 4.7, 50, 0.3),
  ('Sweet potato, baked', '200 g', 180, 4, 41, 0.3),
  ('Quinoa, cooked', '185 g', 222, 8, 39, 3.6),
  ('Broccoli, cooked', '150 g', 53, 3.6, 10.8, 0.6),
  ('Mixed salad', '150 g', 30, 2, 5.5, 0.4),
  ('Olive oil', '1 tbsp (14 g)', 119, 0, 0, 13.5),
  ('Almonds', '30 g', 174, 6.4, 6.5, 15),
  ('Peanut butter', '1 tbsp (16 g)', 94, 3.6, 3.5, 8),
  ('Milk, 2%', '250 ml', 125, 8.3, 12, 5),
  ('Whey protein', '1 scoop (30 g)', 120, 24, 3, 1.5),
  ('Cottage cheese, low fat', '150 g', 123, 17, 6.5, 3.4),
  ('Dark chocolate 70%', '20 g', 120, 1.6, 9, 8.5)
on conflict (name) do nothing;

insert into public.site_images (key, description, path, alt) values
  ('landing_hero', 'Landing page: AI coach section', '/media/site/coach-photo.webp', 'Lifting two dumbbells from the rack'),
  ('landing_community', 'Landing page: community section', '/media/site/community-photo.webp', 'Three people running together at sunrise'),
  ('dashboard_banner', 'Home: banner beside the next workout', '/media/site/banner-photo.webp', '')
on conflict (key) do nothing;

do $$ declare monday date := date_trunc('week', current_date)::date; begin
  if exists (select 1 from public.challenges) then return; end if;
  insert into public.challenges (title, description, metric, target, is_weekly, starts_on, ends_on) values
    ('Three sessions this week', 'Finish three workouts between Monday and Sunday. Any program counts.', 'workouts', 3, true, monday, monday + 6),
    ('600 active minutes', 'Collect 600 minutes of training over four weeks.', 'minutes', 600, false, monday, monday + 27),
    ('Lift 50 tonnes', 'Move a combined 50,000 kg. Every completed set with weight adds to your total.', 'volume', 50000, false, monday - 7, monday + 34);
end $$;
commit;
select 'NEXFIT is ready: ' || count(*) || ' exercises loaded' as result from public.exercises;
