-- Doubt Session Platform: initial schema
--
-- Every table carries institute_id. Row-level security keeps each institute's
-- data separate. Sessions and participants are only changed through the
-- functions at the bottom, which enforce the booking rules in one place.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.member_role as enum ('owner', 'branch_admin', 'faculty', 'student', 'super_admin');
create type public.session_status as enum ('pending', 'open', 'full', 'completed', 'cancelled', 'rejected', 'expired');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'Asia/Kolkata',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  name text not null,
  address text,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- People are added by the institute (CSV import) before they ever log in.
-- user_id is filled in the first time they sign in with that phone number.
-- phone = country code + number, digits only, the way Supabase Auth stores it.
create table public.members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  user_id uuid unique references auth.users (id) on delete set null,
  phone text not null unique check (phone ~ '^[0-9]{10,15}$'),
  full_name text not null,
  role public.member_role not null,
  home_branch_id uuid references public.branches (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.branch_admins (
  member_id uuid not null references public.members (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  primary key (member_id, branch_id)
);

create table public.faculty (
  member_id uuid primary key references public.members (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  default_cap int check (default_cap >= 1),
  default_room text
);

create table public.faculty_branches (
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  room text,
  primary key (faculty_id, branch_id)
);

-- weekday: 1 = Monday ... 7 = Sunday (ISO)
create table public.doubt_hours (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  name text not null,
  course text,
  whatsapp_group_label text
);

create table public.student_batches (
  student_id uuid not null references public.members (id) on delete cascade,
  batch_id uuid not null references public.batches (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  primary key (student_id, batch_id)
);

create table public.syllabus_nodes (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  parent_id uuid references public.syllabus_nodes (id) on delete cascade,
  level text not null check (level in ('course', 'subject', 'chapter', 'topic')),
  name text not null,
  sort int not null default 0
);

create table public.faculty_topics (
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  topic_id uuid not null references public.syllabus_nodes (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  primary key (faculty_id, topic_id)
);

create table public.timetable_weeks (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  status text not null default 'draft' check (status in ('draft', 'published')),
  source_file text,
  created_at timestamptz not null default now(),
  unique (branch_id, week_start)
);

create table public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  week_id uuid not null references public.timetable_weeks (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  day date not null,
  start_time time not null,
  end_time time not null,
  subject text,
  batch_id uuid references public.batches (id) on delete set null,
  room text,
  check (end_time > start_time)
);
create index timetable_entries_faculty_day on public.timetable_entries (faculty_id, day);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  branch_id uuid not null references public.branches (id) on delete cascade,
  faculty_id uuid not null references public.faculty (member_id) on delete cascade,
  topic_id uuid not null references public.syllabus_nodes (id),
  owner_id uuid not null references public.members (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  cap int not null check (cap >= 1),
  room text,
  status public.session_status not null,
  reject_reason text,
  created_at timestamptz not null default now()
);
-- One live session per faculty member per slot, even if two students tap at once.
create unique index sessions_one_per_slot on public.sessions (faculty_id, starts_at)
  where status in ('pending', 'open', 'full');
create index sessions_institute_start on public.sessions (institute_id, starts_at);

create table public.session_participants (
  session_id uuid not null references public.sessions (id) on delete cascade,
  student_id uuid not null references public.members (id) on delete cascade,
  institute_id uuid not null references public.institutes (id) on delete cascade,
  question text not null,
  photo_url text,
  joined_at timestamptz not null default now(),
  attendance text check (attendance in ('present', 'absent')),
  primary key (session_id, student_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  type text not null,
  session_id uuid references public.sessions (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- Saved column mapping for an institute's own timetable Excel layout.
create table public.import_mappings (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes (id) on delete cascade,
  branch_id uuid references public.branches (id) on delete cascade,
  name text not null,
  mapping jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helpers: who is calling, and settings
-- ---------------------------------------------------------------------------

create function public.current_member_id() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select id from members where user_id = auth.uid() and active
$$;

create function public.current_institute_id() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select institute_id from members where user_id = auth.uid() and active
$$;

create function public.current_member_role() returns public.member_role
language sql stable security definer set search_path = public, pg_temp as $$
  select role from members where user_id = auth.uid() and active
$$;

create function public.admin_of_branch(p_branch uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from members m
    where m.user_id = auth.uid() and m.active
      and (
        (m.role = 'owner' and m.institute_id = (select institute_id from branches where id = p_branch))
        or (m.role = 'branch_admin' and exists (
          select 1 from branch_admins ba where ba.member_id = m.id and ba.branch_id = p_branch))
      )
  )
$$;

-- Effective setting for a branch: branch override (only for keys a branch may
-- override) -> institute setting -> built-in default.
create function public.setting(p_branch uuid, p_key text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    case when p_key = any (array[
      'approval_required', 'approval_cutoff_minutes', 'default_cap', 'max_cap',
      'whatsapp_mode', 'digest_time'
    ]) then b.settings -> p_key end,
    i.settings -> p_key,
    jsonb_build_object(
      'approval_required', false,
      'approval_cutoff_minutes', 120,
      'default_cap', 10,
      'max_cap', 10,
      'faculty_can_set_cap', true,
      'booking_window_days', 7,
      'join_cutoff_minutes', 15,
      'cancel_cutoff_minutes', 60,
      'max_open_sessions_per_student', 2,
      'travel_buffer_minutes', 30,
      'whatsapp_mode', 'one_tap',
      'digest_time', '07:30'
    ) -> p_key
  )
  from branches b join institutes i on i.id = b.institute_id
  where b.id = p_branch
$$;

create function public.setting_int(p_branch uuid, p_key text) returns int
language sql stable set search_path = public, pg_temp as $$
  select (public.setting(p_branch, p_key))::int
$$;

create function public.setting_bool(p_branch uuid, p_key text) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select (public.setting(p_branch, p_key))::boolean
$$;

-- ---------------------------------------------------------------------------
-- Slots
-- ---------------------------------------------------------------------------

-- 30-minute slots for one faculty member between two dates (in the institute's
-- time zone). A slot comes from doubt hours, needs a published timetable for
-- that branch and week, and is removed when it overlaps a lecture (plus the
-- travel buffer if the lecture is at another branch) or a block.
-- session_id is set when a live session already holds the slot.
create function public.faculty_slots(p_faculty uuid, p_from date, p_to date)
returns table (branch_id uuid, starts_at timestamptz, ends_at timestamptz, session_id uuid)
language sql stable security definer set search_path = public, pg_temp as $$
  with fac as (
    select f.member_id, i.timezone
    from faculty f join institutes i on i.id = f.institute_id
    where f.member_id = p_faculty and f.institute_id = current_institute_id()
  ),
  days as (
    select d::date as day from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d
  ),
  raw as (
    select dh.branch_id, fac.timezone, d.day, gs as local_start
    from fac
    join doubt_hours dh on dh.faculty_id = fac.member_id
    join days d on extract(isodow from d.day) = dh.weekday
    join timetable_weeks tw
      on tw.branch_id = dh.branch_id
     and tw.week_start = date_trunc('week', d.day)::date
     and tw.status = 'published'
    cross join lateral generate_series(
      -- round the start up to the next :00 or :30
      date_bin(interval '30 minutes', d.day + dh.start_time + interval '29 minutes 59 seconds', d.day::timestamp),
      d.day + dh.end_time - interval '30 minutes',
      interval '30 minutes'
    ) gs
  ),
  slots as (
    select r.branch_id, r.day, r.timezone,
           r.local_start at time zone r.timezone as starts_at,
           (r.local_start + interval '30 minutes') at time zone r.timezone as ends_at
    from raw r
  )
  select s.branch_id, s.starts_at, s.ends_at,
    (select x.id from sessions x
      where x.faculty_id = p_faculty and x.starts_at = s.starts_at
        and x.status in ('pending', 'open', 'full')
      limit 1) as session_id
  from slots s
  where s.starts_at > now()
    and s.day <= (now() at time zone s.timezone)::date + setting_int(s.branch_id, 'booking_window_days')
    and not exists (
      select 1
      from timetable_entries te
      join timetable_weeks tw2 on tw2.id = te.week_id and tw2.status = 'published'
      cross join lateral (
        select case when te.branch_id <> s.branch_id
          then make_interval(mins => setting_int(s.branch_id, 'travel_buffer_minutes'))
          else interval '0' end as buffer
      ) b
      where te.faculty_id = p_faculty
        and te.day = s.day
        and ((te.day + te.start_time) at time zone s.timezone) - b.buffer < s.ends_at
        and ((te.day + te.end_time) at time zone s.timezone) + b.buffer > s.starts_at
    )
    and not exists (
      select 1 from blocks bl
      where bl.faculty_id = p_faculty and bl.starts_at < s.ends_at and bl.ends_at > s.starts_at
    )
  order by s.starts_at
$$;

-- ---------------------------------------------------------------------------
-- Session rules
-- ---------------------------------------------------------------------------

-- Pending sessions past their approval cutoff expire; live sessions whose time
-- has passed complete. Called before booking actions and by a scheduled job.
create function public.expire_stale_sessions(p_faculty uuid default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update sessions s set status = 'expired'
  where s.status = 'pending'
    and (p_faculty is null or s.faculty_id = p_faculty)
    and now() >= s.starts_at - make_interval(mins => setting_int(s.branch_id, 'approval_cutoff_minutes'));

  update sessions s set status = 'completed'
  where s.status in ('open', 'full')
    and (p_faculty is null or s.faculty_id = p_faculty)
    and s.ends_at <= now();
end $$;

create function public.run_maintenance() returns void
language sql security definer set search_path = public, pg_temp as $$
  select public.expire_stale_sessions(null)
$$;

create function public.student_busy(p_student uuid, p_start timestamptz, p_end timestamptz) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from session_participants p join sessions s on s.id = p.session_id
    where p.student_id = p_student
      and s.status in ('pending', 'open', 'full')
      and s.starts_at < p_end and s.ends_at > p_start
  )
$$;

create function public.notify_participants(p_session uuid, p_type text, p_except uuid default null) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into notifications (institute_id, member_id, type, session_id)
  select p.institute_id, p.student_id, p_type, p_session
  from session_participants p
  where p.session_id = p_session and p.student_id is distinct from p_except
$$;

create function public.require_member(p_role public.member_role) returns public.members
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_me members;
begin
  select * into v_me from members where user_id = auth.uid() and active;
  if v_me.id is null then
    raise exception 'Your phone number is not registered with an institute';
  end if;
  if v_me.role <> p_role then
    raise exception 'Only % accounts can do this', p_role;
  end if;
  return v_me;
end $$;

-- A student opens a session: one faculty member, one of their topics, one free slot.
create function public.create_session(p_faculty uuid, p_topic uuid, p_starts_at timestamptz, p_question text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_fac faculty;
  v_tz text;
  v_day date;
  v_slot record;
  v_cap int;
  v_status session_status;
  v_id uuid;
begin
  v_me := require_member('student');
  if coalesce(trim(p_question), '') = '' then
    raise exception 'Please write your question';
  end if;

  select * into v_fac from faculty where member_id = p_faculty and institute_id = v_me.institute_id;
  if v_fac.member_id is null then
    raise exception 'Faculty member not found';
  end if;
  if not exists (select 1 from faculty_topics where faculty_id = p_faculty and topic_id = p_topic) then
    raise exception 'This faculty member does not take doubts on that topic';
  end if;

  perform expire_stale_sessions(p_faculty);

  select timezone into v_tz from institutes where id = v_me.institute_id;
  v_day := (p_starts_at at time zone v_tz)::date;
  select * into v_slot from faculty_slots(p_faculty, v_day, v_day) s where s.starts_at = p_starts_at;
  if not found then
    raise exception 'That slot is not available';
  end if;
  if v_slot.session_id is not null then
    raise exception 'That slot was just taken. Join that session or pick another slot';
  end if;

  if (select count(*) from sessions
      where owner_id = v_me.id and status in ('pending', 'open', 'full') and starts_at > now())
     >= setting_int(v_slot.branch_id, 'max_open_sessions_per_student') then
    raise exception 'You already have % upcoming sessions that you opened',
      setting_int(v_slot.branch_id, 'max_open_sessions_per_student');
  end if;
  if student_busy(v_me.id, p_starts_at, v_slot.ends_at) then
    raise exception 'You are already in a session at that time';
  end if;

  v_cap := setting_int(v_slot.branch_id, 'default_cap');
  if setting_bool(v_slot.branch_id, 'faculty_can_set_cap') and v_fac.default_cap is not null then
    v_cap := v_fac.default_cap;
  end if;
  v_cap := least(greatest(v_cap, 1), setting_int(v_slot.branch_id, 'max_cap'));

  if setting_bool(v_slot.branch_id, 'approval_required') then
    v_status := 'pending';
  elsif v_cap = 1 then
    v_status := 'full';
  else
    v_status := 'open';
  end if;

  insert into sessions (institute_id, branch_id, faculty_id, topic_id, owner_id, starts_at, ends_at, cap, room, status)
  values (
    v_me.institute_id, v_slot.branch_id, p_faculty, p_topic, v_me.id, p_starts_at, v_slot.ends_at, v_cap,
    coalesce((select room from faculty_branches where faculty_id = p_faculty and branch_id = v_slot.branch_id),
             v_fac.default_room),
    v_status
  )
  returning id into v_id;

  insert into session_participants (session_id, student_id, institute_id, question)
  values (v_id, v_me.id, v_me.institute_id, trim(p_question));

  insert into notifications (institute_id, member_id, type, session_id)
  values (v_me.institute_id, p_faculty,
          case when v_status = 'pending' then 'approval_request' else 'session_opened' end, v_id);

  return v_id;
exception
  when unique_violation then
    raise exception 'That slot was just taken. Join that session or pick another slot';
end $$;

create function public.join_session(p_session uuid, p_question text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_s sessions;
  v_count int;
begin
  v_me := require_member('student');
  if coalesce(trim(p_question), '') = '' then
    raise exception 'Please write your question';
  end if;

  select * into v_s from sessions where id = p_session and institute_id = v_me.institute_id for update;
  if v_s.id is null then
    raise exception 'Session not found';
  end if;
  if v_s.status = 'full' then
    raise exception 'This session is full';
  end if;
  if v_s.status not in ('pending', 'open') then
    raise exception 'This session is not open for joining';
  end if;
  if v_s.status = 'pending'
     and now() >= v_s.starts_at - make_interval(mins => setting_int(v_s.branch_id, 'approval_cutoff_minutes')) then
    raise exception 'This session was not approved in time';
  end if;
  if now() > v_s.starts_at - make_interval(mins => setting_int(v_s.branch_id, 'join_cutoff_minutes')) then
    raise exception 'Joining has closed for this session';
  end if;
  if exists (select 1 from session_participants where session_id = p_session and student_id = v_me.id) then
    raise exception 'You have already joined this session';
  end if;
  if student_busy(v_me.id, v_s.starts_at, v_s.ends_at) then
    raise exception 'You are already in a session at that time';
  end if;

  select count(*) into v_count from session_participants where session_id = p_session;
  if v_count >= v_s.cap then
    raise exception 'This session is full';
  end if;

  insert into session_participants (session_id, student_id, institute_id, question)
  values (p_session, v_me.id, v_me.institute_id, trim(p_question));

  if v_count + 1 >= v_s.cap and v_s.status = 'open' then
    update sessions set status = 'full' where id = p_session;
  end if;

  insert into notifications (institute_id, member_id, type, session_id)
  values (v_me.institute_id, v_s.owner_id, 'participant_joined', p_session);
end $$;

create function public.leave_session(p_session uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_s sessions;
  v_next uuid;
begin
  v_me := require_member('student');
  select * into v_s from sessions where id = p_session and institute_id = v_me.institute_id for update;
  if v_s.id is null or not exists (
    select 1 from session_participants where session_id = p_session and student_id = v_me.id) then
    raise exception 'You are not in this session';
  end if;
  if v_s.status not in ('pending', 'open', 'full') then
    raise exception 'This session can no longer be changed';
  end if;
  if now() > v_s.starts_at - make_interval(mins => setting_int(v_s.branch_id, 'cancel_cutoff_minutes')) then
    raise exception 'It is too late to leave this session';
  end if;

  delete from session_participants where session_id = p_session and student_id = v_me.id;

  select student_id into v_next from session_participants
  where session_id = p_session order by joined_at limit 1;

  if v_next is null then
    update sessions set status = 'cancelled' where id = p_session;
    insert into notifications (institute_id, member_id, type, session_id)
    values (v_s.institute_id, v_s.faculty_id, 'session_cancelled', p_session);
  else
    update sessions
    set owner_id = case when owner_id = v_me.id then v_next else owner_id end,
        status = case when status = 'full' then 'open'::session_status else status end
    where id = p_session;
  end if;
end $$;

create function public.decide_session(p_session uuid, p_approve boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_s sessions;
  v_count int;
begin
  v_me := require_member('faculty');
  select * into v_s from sessions where id = p_session and faculty_id = v_me.id for update;
  if v_s.id is null then
    raise exception 'Session not found';
  end if;
  if v_s.status <> 'pending' then
    raise exception 'Only pending sessions can be approved or rejected';
  end if;
  if now() >= v_s.starts_at - make_interval(mins => setting_int(v_s.branch_id, 'approval_cutoff_minutes')) then
    raise exception 'The approval cutoff for this session has passed';
  end if;

  if p_approve then
    select count(*) into v_count from session_participants where session_id = p_session;
    update sessions
    set status = case when v_count >= cap then 'full'::session_status else 'open'::session_status end
    where id = p_session;
    perform notify_participants(p_session, 'session_approved');
  else
    if coalesce(trim(p_reason), '') = '' then
      raise exception 'Please give a reason for rejecting';
    end if;
    update sessions set status = 'rejected', reject_reason = trim(p_reason) where id = p_session;
    perform notify_participants(p_session, 'session_rejected');
  end if;
end $$;

create function public.cancel_session(p_session uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_s sessions;
begin
  v_me := require_member('faculty');
  select * into v_s from sessions where id = p_session and faculty_id = v_me.id for update;
  if v_s.id is null then
    raise exception 'Session not found';
  end if;
  if v_s.status not in ('pending', 'open', 'full') or v_s.starts_at <= now() then
    raise exception 'This session can no longer be cancelled';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Please give a reason for cancelling';
  end if;
  update sessions set status = 'cancelled', reject_reason = trim(p_reason) where id = p_session;
  perform notify_participants(p_session, 'session_cancelled');
end $$;

create function public.mark_attendance(p_session uuid, p_student uuid, p_present boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_me members;
  v_s sessions;
begin
  v_me := require_member('faculty');
  select * into v_s from sessions where id = p_session and faculty_id = v_me.id;
  if v_s.id is null then
    raise exception 'Session not found';
  end if;
  if v_s.starts_at > now() then
    raise exception 'Attendance can be marked once the session starts';
  end if;
  if v_s.status not in ('open', 'full', 'completed') then
    raise exception 'This session did not run';
  end if;
  update session_participants
  set attendance = case when p_present then 'present' else 'absent' end
  where session_id = p_session and student_id = p_student;
  if not found then
    raise exception 'That student is not in this session';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Linking a login to the member the institute added
-- ---------------------------------------------------------------------------

create function public.claim_member() returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  update members m set user_id = auth.uid()
  where m.user_id is null
    and m.phone = (select u.phone from auth.users u where u.id = auth.uid())
  returning m.id into v_id;
  if v_id is null then
    select id into v_id from members where user_id = auth.uid();
  end if;
  return v_id;
end $$;

create function public.link_member_on_signup() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.phone is not null then
    update public.members set user_id = new.id where user_id is null and phone = new.phone;
  end if;
  return new;
end $$;

create trigger link_member_on_signup
after insert or update of phone on auth.users
for each row execute function public.link_member_on_signup();

-- ---------------------------------------------------------------------------
-- Read views
-- ---------------------------------------------------------------------------
-- These run with the view owner's rights and filter to the caller's institute
-- themselves, so students can see faculty names without seeing phone numbers.

create view public.directory as
select m.id, m.institute_id, m.full_name, m.role, m.home_branch_id
from public.members m
where m.institute_id = public.current_institute_id() and m.active;

create view public.topic_paths as
select t.id as topic_id, t.institute_id, t.name as topic_name, ch.name as chapter_name,
       sub.id as subject_id, sub.name as subject_name, crs.name as course_name, t.sort
from public.syllabus_nodes t
left join public.syllabus_nodes ch on ch.id = t.parent_id
left join public.syllabus_nodes sub on sub.id = ch.parent_id
left join public.syllabus_nodes crs on crs.id = sub.parent_id
where t.level = 'topic' and t.institute_id = public.current_institute_id();

create view public.faculty_topic_cards as
select ft.faculty_id, tp.*
from public.faculty_topics ft
join public.topic_paths tp on tp.topic_id = ft.topic_id
where ft.institute_id = public.current_institute_id();

create view public.session_cards as
select s.id, s.institute_id, s.branch_id, b.name as branch_name,
       s.faculty_id, fm.full_name as faculty_name,
       s.topic_id, tp.topic_name, tp.chapter_name, tp.subject_id, tp.subject_name, tp.course_name,
       s.starts_at, s.ends_at, s.room, s.cap, s.status, s.owner_id, s.reject_reason,
       (select count(*) from public.session_participants p where p.session_id = s.id)::int as participant_count,
       exists (
         select 1 from public.session_participants p
         where p.session_id = s.id and p.student_id = public.current_member_id()
       ) as i_joined
from public.sessions s
join public.branches b on b.id = s.branch_id
join public.members fm on fm.id = s.faculty_id
join public.topic_paths tp on tp.topic_id = s.topic_id
where s.institute_id = public.current_institute_id();

create view public.participant_cards as
select p.session_id, p.student_id, split_part(m.full_name, ' ', 1) as first_name,
       p.question, p.joined_at, p.attendance
from public.session_participants p
join public.members m on m.id = p.student_id
where p.institute_id = public.current_institute_id();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.institutes enable row level security;
create policy institutes_read on public.institutes for select to authenticated
  using (id = public.current_institute_id());
create policy institutes_owner_update on public.institutes for update to authenticated
  using (id = public.current_institute_id() and public.current_member_role() = 'owner');

alter table public.members enable row level security;
create policy members_read on public.members for select to authenticated
  using (
    user_id = auth.uid()
    or (institute_id = public.current_institute_id() and public.current_member_role() in ('owner', 'branch_admin'))
  );
create policy members_owner_write on public.members for all to authenticated
  using (institute_id = public.current_institute_id() and public.current_member_role() = 'owner')
  with check (institute_id = public.current_institute_id() and public.current_member_role() = 'owner');
create policy members_branch_admin_write on public.members for all to authenticated
  using (institute_id = public.current_institute_id() and role in ('faculty', 'student')
         and public.admin_of_branch(home_branch_id))
  with check (institute_id = public.current_institute_id() and role in ('faculty', 'student')
              and public.admin_of_branch(home_branch_id));

alter table public.notifications enable row level security;
create policy notifications_own on public.notifications for select to authenticated
  using (member_id = public.current_member_id());
create policy notifications_mark_read on public.notifications for update to authenticated
  using (member_id = public.current_member_id()) with check (member_id = public.current_member_id());

-- Everyone in an institute can read its operational tables.
do $$
declare t text;
begin
  foreach t in array array[
    'branches', 'branch_admins', 'faculty', 'faculty_branches', 'doubt_hours', 'batches',
    'student_batches', 'syllabus_nodes', 'faculty_topics', 'timetable_weeks', 'timetable_entries',
    'blocks', 'sessions', 'session_participants', 'import_mappings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (institute_id = public.current_institute_id())',
      t || '_read', t);
  end loop;
end $$;

-- The owner can change everything except sessions, which go through the functions above.
do $$
declare t text;
begin
  foreach t in array array[
    'branches', 'branch_admins', 'faculty', 'faculty_branches', 'doubt_hours', 'batches',
    'student_batches', 'syllabus_nodes', 'faculty_topics', 'timetable_weeks', 'timetable_entries',
    'blocks', 'import_mappings'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (institute_id = public.current_institute_id() and public.current_member_role() = ''owner'')
         with check (institute_id = public.current_institute_id() and public.current_member_role() = ''owner'')',
      t || '_owner_write', t);
  end loop;
end $$;

-- Branch admins manage their own branch's rows.
do $$
declare t text;
begin
  foreach t in array array[
    'faculty_branches', 'doubt_hours', 'batches', 'timetable_weeks', 'timetable_entries', 'import_mappings'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (public.admin_of_branch(branch_id)) with check (public.admin_of_branch(branch_id))',
      t || '_branch_admin_write', t);
  end loop;
end $$;

create policy syllabus_branch_admin_write on public.syllabus_nodes for all to authenticated
  using (institute_id = public.current_institute_id() and public.current_member_role() = 'branch_admin')
  with check (institute_id = public.current_institute_id() and public.current_member_role() = 'branch_admin');

-- Faculty manage their own topics, doubt hours, blocks and cap.
create policy faculty_topics_self on public.faculty_topics for all to authenticated
  using (faculty_id = public.current_member_id()) with check (faculty_id = public.current_member_id());
create policy doubt_hours_self on public.doubt_hours for all to authenticated
  using (faculty_id = public.current_member_id()) with check (faculty_id = public.current_member_id());
create policy blocks_self on public.blocks for all to authenticated
  using (faculty_id = public.current_member_id()) with check (faculty_id = public.current_member_id());
create policy faculty_self_update on public.faculty for update to authenticated
  using (member_id = public.current_member_id()) with check (member_id = public.current_member_id());

-- ---------------------------------------------------------------------------
-- Grants: signed-in users only; nothing for anonymous visitors.
-- ---------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
