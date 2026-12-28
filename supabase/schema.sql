-- =============================================================================
-- BELGAVI BATTLEGROUNDS — DATABASE SCHEMA (Supabase / PostgreSQL)
-- Organised by Team Farretic Esports | Play • Compete • Win
--
-- SECURITY NOTE:
--   Room IDs and Room Passwords are NEVER stored in this database.
--   They are shared strictly via WhatsApp to confirmed teams only.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES (synced with auth.users; role defaults to 'captain')
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role text not null default 'captain' check (role in ('captain', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create a captain profile when a user signs in with Google
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'avatar_url',
    'captain'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when excluded.full_name <> '' then excluded.full_name else public.profiles.full_name end,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. TOURNAMENT SETTINGS (singleton row id = 1)
-- -----------------------------------------------------------------------------
create table if not exists public.tournament_settings (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Belgavi Battlegrounds',
  organiser text not null default 'Team Farretic Esports',
  max_teams integer not null default 34 check (max_teams > 0),
  entry_fee_inr integer not null default 300 check (entry_fee_inr >= 0),
  prize_pool_inr integer not null default 6000 check (prize_pool_inr >= 0),
  registration_closes_at timestamptz not null default '2027-01-13T23:59:59+05:30',
  group_stage_date text not null default '22 Jan 2027',
  lcq_date text not null default '23 Jan 2027',
  finals_date text not null default '24 Jan 2027',
  group_a_size integer not null default 17,
  group_b_size integer not null default 17,
  groups_locked boolean not null default false,
  groups_locked_at timestamptz,
  match_timings jsonb not null default '[]'::jsonb,
  rules_sections jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. TEAMS (one login per team via unique captain_user_id)
-- -----------------------------------------------------------------------------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  captain_user_id uuid not null unique references auth.users(id) on delete cascade,
  captain_name text not null check (char_length(trim(captain_name)) >= 2),
  captain_email text not null,
  leader_phone text not null check (leader_phone ~ '^[6-9][0-9]{9}$'),
  team_name text not null check (char_length(trim(team_name)) between 2 and 40),
  team_name_norm text generated always as (lower(regexp_replace(trim(team_name), '\s+', ' ', 'g'))) stored,
  utr text not null check (utr ~ '^[0-9]{12}$'),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  rejection_reason text,
  group_name text check (group_name in ('A', 'B')),
  room_slot integer check (room_slot is null or room_slot between 3 and 24),
  current_stage text not null default 'pending_verification' check (
    current_stage in (
      'pending_verification',
      'group_stage',
      'lcq',
      'grand_finals',
      'eliminated',
      'rejected'
    )
  ),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Duplicate blocking for active (pending + confirmed) slots.
-- Rejected teams do NOT hold a slot, team name, or UTR.
create unique index if not exists teams_unique_active_name_idx
  on public.teams (team_name_norm)
  where status in ('pending', 'confirmed');

create unique index if not exists teams_unique_active_utr_idx
  on public.teams (utr)
  where status in ('pending', 'confirmed');

create index if not exists teams_status_idx on public.teams (status);
create index if not exists teams_group_idx on public.teams (group_name);
create index if not exists teams_stage_idx on public.teams (current_stage);

create unique index if not exists teams_unique_group_room_slot_idx
  on public.teams (group_name, room_slot)
  where status = 'confirmed' and group_name is not null and room_slot is not null;

-- -----------------------------------------------------------------------------
-- 4. PLAYERS (4 required + 1 optional substitute per team)
-- -----------------------------------------------------------------------------
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  slot_number integer not null check (slot_number between 1 and 5),
  is_substitute boolean not null default false,
  ign text not null check (char_length(trim(ign)) between 2 and 32),
  uid text not null check (uid ~ '^[0-9]{6,16}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_id, slot_number)
);

-- Block duplicate BGMI UIDs across all active (pending + confirmed) teams
create unique index if not exists players_unique_active_uid_idx
  on public.players (uid)
  where is_active = true;

create index if not exists players_team_id_idx on public.players (team_id);

-- Automatically sync players.is_active with teams.status
create or replace function public.sync_players_active_state()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    update public.players
      set is_active = (new.status in ('pending', 'confirmed')),
          updated_at = now()
      where team_id = new.id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_teams_sync_players_active on public.teams;
create trigger trg_teams_sync_players_active
  before update on public.teams
  for each row execute function public.sync_players_active_state();

-- -----------------------------------------------------------------------------
-- 5. MATCHES (3 matches per stage: GROUP_A, GROUP_B, LCQ, GRAND_FINALS)
-- -----------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  stage text not null check (stage in ('GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS')),
  match_number integer not null check (match_number between 1 and 3),
  map_name text,             -- Placeholder until organiser sets maps
  scheduled_time text,       -- Placeholder until organiser sets timings
  is_saved boolean not null default false,
  is_locked boolean not null default false,
  saved_at timestamptz,
  saved_by uuid references auth.users(id),
  unique (stage, match_number)
);

-- -----------------------------------------------------------------------------
-- 6. MATCH SCORES (total_points auto-calculated = kills + position_points)
-- -----------------------------------------------------------------------------
create table if not exists public.match_scores (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  wwcd boolean not null default false,
  kills integer not null default 0 check (kills >= 0 and kills <= 100),
  position_points integer not null default 0 check (position_points >= 0 and position_points <= 10),
  penalty integer not null default 0 check (penalty >= 0 and penalty <= 200),
  penalty_notes text,
  total_points integer generated always as (kills + position_points - penalty) stored,
  updated_at timestamptz not null default now(),
  unique (match_id, team_id)
);

create index if not exists match_scores_match_idx on public.match_scores (match_id);
create index if not exists match_scores_team_idx on public.match_scores (team_id);

-- -----------------------------------------------------------------------------
-- 7. STAGE STANDINGS (computed snapshot per stage; recalculated on save/edit)
-- -----------------------------------------------------------------------------
create table if not exists public.stage_standings (
  stage text not null check (stage in ('GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS')),
  team_id uuid not null references public.teams(id) on delete cascade,
  matches_played integer not null default 0,
  wwcd integer not null default 0,
  kills integer not null default 0,
  position_points integer not null default 0,
  penalty integer not null default 0,
  total_points integer not null default 0,
  rank integer not null default 0,
  qualification_status text not null default 'active' check (
    qualification_status in (
      'active',
      'direct_finals',
      'lcq',
      'finals_from_lcq',
      'eliminated',
      'champion',
      'runner_up',
      'third_place'
    )
  ),
  is_provisional boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (stage, team_id)
);

-- -----------------------------------------------------------------------------
-- 8. EMAIL LOGS (tracks every HTTPS Brevo/Resend email & allows admin retry)
-- -----------------------------------------------------------------------------
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid references public.teams(id) on delete set null,
  recipient_email text not null,
  event_type text not null check (
    event_type in ('registration_received', 'team_confirmed', 'team_rejected')
  ),
  provider text not null,
  provider_message_id text,
  status text not null check (status in ('queued', 'sent', 'failed')),
  attempts integer not null default 1,
  error_message text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists email_logs_team_idx on public.email_logs (team_id);
create index if not exists email_logs_status_idx on public.email_logs (status);

-- -----------------------------------------------------------------------------
-- 9. HELPER: is_admin()
-- -----------------------------------------------------------------------------
create or replace function public.is_admin(check_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = check_user_id
      and role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 10. ATOMIC REGISTRATION RPC (enforces 34-slot cap, deadline & uniqueness)
--     Called ONLY by the backend Express service using service_role.
-- -----------------------------------------------------------------------------
create or replace function public.register_team_atomic(
  p_captain_user_id uuid,
  p_captain_name text,
  p_captain_email text,
  p_leader_phone text,
  p_team_name text,
  p_utr text,
  p_players jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.tournament_settings%rowtype;
  v_active_count integer;
  v_existing public.teams%rowtype;
  v_team public.teams%rowtype;
  v_player jsonb;
  v_idx integer := 0;
  v_uid_list text[] := array[]::text[];
  v_uid text;
  v_ign text;
  v_norm_name text;
  v_is_resubmission boolean := false;
begin
  -- Serialize concurrent registration attempts for the 34-slot cap
  perform pg_advisory_xact_lock(7204785420);

  select * into v_settings from public.tournament_settings where id = 1;
  if not found then
    raise exception 'TOURNAMENT_NOT_CONFIGURED';
  end if;

  -- Enforce closing date on server/DB
  if now() > v_settings.registration_closes_at then
    raise exception 'REGISTRATION_CLOSED';
  end if;

  -- Validate player array length (4 required, 1 optional sub = 4 or 5)
  if jsonb_typeof(p_players) <> 'array'
     or jsonb_array_length(p_players) < 4
     or jsonb_array_length(p_players) > 5 then
    raise exception 'INVALID_PLAYER_COUNT';
  end if;

  -- Check if captain already has a team
  select * into v_existing from public.teams where captain_user_id = p_captain_user_id;
  if found and v_existing.status in ('pending', 'confirmed') then
    raise exception 'CAPTAIN_ALREADY_REGISTERED';
  end if;

  -- Count slots held (pending + confirmed; rejected teams do NOT hold a slot)
  select count(*) into v_active_count
    from public.teams
    where status in ('pending', 'confirmed');

  if v_active_count >= v_settings.max_teams then
    raise exception 'SLOTS_FULL';
  end if;

  -- Pre-check duplicate team name / UTR / UIDs cleanly
  v_norm_name := lower(regexp_replace(trim(p_team_name), '\s+', ' ', 'g'));
  if exists (
    select 1 from public.teams
    where team_name_norm = v_norm_name
      and status in ('pending', 'confirmed')
  ) then
    raise exception 'DUPLICATE_TEAM_NAME';
  end if;

  if exists (
    select 1 from public.teams
    where utr = trim(p_utr)
      and status in ('pending', 'confirmed')
  ) then
    raise exception 'DUPLICATE_UTR';
  end if;

  for v_player in select * from jsonb_array_elements(p_players)
  loop
    v_uid := trim(coalesce(v_player ->> 'uid', ''));
    v_ign := trim(coalesce(v_player ->> 'ign', ''));
    if v_uid !~ '^[0-9]{6,16}$' then
      raise exception 'INVALID_UID';
    end if;
    if char_length(v_ign) < 2 or char_length(v_ign) > 32 then
      raise exception 'INVALID_IGN';
    end if;
    if v_uid = any(v_uid_list) then
      raise exception 'DUPLICATE_UID_IN_TEAM';
    end if;
    if exists (
      select 1 from public.players
      where uid = v_uid and is_active = true
    ) then
      raise exception 'DUPLICATE_UID';
    end if;
    v_uid_list := array_append(v_uid_list, v_uid);
  end loop;

  -- Insert new team OR resubmit rejected captain's row
  if v_existing.id is not null and v_existing.status = 'rejected' then
    v_is_resubmission := true;
    update public.teams
      set captain_name = trim(p_captain_name),
          captain_email = lower(trim(p_captain_email)),
          leader_phone = trim(p_leader_phone),
          team_name = trim(p_team_name),
          utr = trim(p_utr),
          status = 'pending',
          rejection_reason = null,
          current_stage = 'pending_verification',
          group_name = null,
          reviewed_by = null,
          reviewed_at = null,
          updated_at = now()
      where id = v_existing.id
      returning * into v_team;

    delete from public.players where team_id = v_team.id;
  else
    insert into public.teams (
      captain_user_id,
      captain_name,
      captain_email,
      leader_phone,
      team_name,
      utr,
      status,
      current_stage
    )
    values (
      p_captain_user_id,
      trim(p_captain_name),
      lower(trim(p_captain_email)),
      trim(p_leader_phone),
      trim(p_team_name),
      trim(p_utr),
      'pending',
      'pending_verification'
    )
    returning * into v_team;
  end if;

  -- Insert 4 main players + optional 5th substitute
  v_idx := 0;
  for v_player in select * from jsonb_array_elements(p_players)
  loop
    v_idx := v_idx + 1;
    insert into public.players (team_id, slot_number, is_substitute, ign, uid, is_active)
    values (
      v_team.id,
      v_idx,
      (v_idx = 5),
      trim(v_player ->> 'ign'),
      trim(v_player ->> 'uid'),
      true
    );
  end loop;

  return jsonb_build_object(
    'team_id', v_team.id,
    'team_name', v_team.team_name,
    'status', v_team.status,
    'current_stage', v_team.current_stage,
    'is_resubmission', v_is_resubmission
  );
end;
$$;

-- Restrict RPC execution strictly to service_role (never browser anon/auth)
revoke all on function public.register_team_atomic(uuid, text, text, text, text, text, jsonb) from public;
revoke all on function public.register_team_atomic(uuid, text, text, text, text, text, jsonb) from anon, authenticated;
grant execute on function public.register_team_atomic(uuid, text, text, text, text, text, jsonb) to service_role;

-- -----------------------------------------------------------------------------
-- 11. PUBLIC SANITIZED VIEWS (no phone, no UID, no UTR, no email!)
-- -----------------------------------------------------------------------------
create or replace view public.public_tournament_summary as
select
  s.name,
  s.organiser,
  s.max_teams,
  s.entry_fee_inr,
  s.prize_pool_inr,
  s.registration_closes_at,
  s.group_stage_date,
  s.lcq_date,
  s.finals_date,
  s.groups_locked,
  s.match_timings,
  s.rules_sections,
  (select count(*) from public.teams t where t.status in ('pending', 'confirmed'))::int as slots_taken,
  greatest(0, s.max_teams - (select count(*) from public.teams t where t.status in ('pending', 'confirmed')))::int as slots_left,
  (select count(*) from public.teams t where t.status = 'confirmed')::int as confirmed_count
from public.tournament_settings s
where s.id = 1;

create or replace view public.public_teams as
select
  id,
  team_name,
  group_name,
  room_slot,
  status,
  current_stage
from public.teams
where status = 'confirmed';

create or replace view public.public_standings as
select
  st.stage,
  st.rank,
  st.team_id,
  t.team_name,
  t.group_name,
  st.matches_played,
  st.wwcd,
  st.kills,
  st.position_points,
  st.penalty,
  st.total_points,
  st.qualification_status,
  st.is_provisional,
  st.updated_at
from public.stage_standings st
join public.teams t on t.id = st.team_id
where t.status = 'confirmed';

create or replace view public.public_matches as
select
  id,
  stage,
  match_number,
  map_name,
  scheduled_time,
  is_saved,
  is_locked,
  saved_at
from public.matches;
