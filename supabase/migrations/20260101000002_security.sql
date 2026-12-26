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
