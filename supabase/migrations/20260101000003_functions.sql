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
