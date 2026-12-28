-- =============================================================================
-- BELGAVI BATTLEGROUNDS — ROW LEVEL SECURITY (RLS) POLICIES
-- Security model:
--   • RLS enabled on EVERY table.
--   • Phone numbers, UIDs, UTRs, and emails are strictly private.
--   • Captains can READ only their own profile, team, and players.
--   • Captains CANNOT modify status, group_name, current_stage, scores, or logs.
--   • All writes flow through the Render backend (service_role) after strict
--     Supabase JWT verification & server-side validation.
--   • Admins can read/inspect admin tables directly if needed.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.tournament_settings enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.matches enable row level security;
alter table public.match_scores enable row level security;
alter table public.stage_standings enable row level security;
alter table public.email_logs enable row level security;

-- Force RLS even for table owners where appropriate (service_role bypasses RLS in Supabase)
alter table public.teams force row level security;
alter table public.players force row level security;
alter table public.email_logs force row level security;

-- -----------------------------------------------------------------------------
-- PROFILES
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

-- Prevent users from self-promoting their role to admin!
drop policy if exists "profiles_update_own_non_role" on public.profiles;
create policy "profiles_update_own_non_role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- -----------------------------------------------------------------------------
-- TOURNAMENT SETTINGS (public read; admin write only)
-- -----------------------------------------------------------------------------
drop policy if exists "settings_public_read" on public.tournament_settings;
create policy "settings_public_read"
  on public.tournament_settings for select
  using (true);

drop policy if exists "settings_admin_update" on public.tournament_settings;
create policy "settings_admin_update"
  on public.tournament_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- TEAMS (private! phone, UTR, email never readable by other captains or anon)
-- -----------------------------------------------------------------------------
drop policy if exists "teams_select_own_or_admin" on public.teams;
create policy "teams_select_own_or_admin"
  on public.teams for select
  using (captain_user_id = auth.uid() or public.is_admin());

-- Direct browser INSERT/UPDATE/DELETE blocked for captains.
-- Registration goes through the Express server -> register_team_atomic().
drop policy if exists "teams_admin_update" on public.teams;
create policy "teams_admin_update"
  on public.teams for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "teams_admin_delete" on public.teams;
create policy "teams_admin_delete"
  on public.teams for delete
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- PLAYERS (private! UIDs only readable by owning captain or admin)
-- -----------------------------------------------------------------------------
drop policy if exists "players_select_own_or_admin" on public.players;
create policy "players_select_own_or_admin"
  on public.players for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.teams t
      where t.id = players.team_id
        and t.captain_user_id = auth.uid()
    )
  );

drop policy if exists "players_admin_all" on public.players;
create policy "players_admin_all"
  on public.players for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- MATCHES (public read; admin write)
-- -----------------------------------------------------------------------------
drop policy if exists "matches_public_read" on public.matches;
create policy "matches_public_read"
  on public.matches for select
  using (true);

drop policy if exists "matches_admin_all" on public.matches;
create policy "matches_admin_all"
  on public.matches for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- MATCH SCORES (public read of points allowed; write admin-only)
-- -----------------------------------------------------------------------------
drop policy if exists "match_scores_public_read" on public.match_scores;
create policy "match_scores_public_read"
  on public.match_scores for select
  using (true);

drop policy if exists "match_scores_admin_all" on public.match_scores;
create policy "match_scores_admin_all"
  on public.match_scores for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- STAGE STANDINGS (public read; write admin-only)
-- -----------------------------------------------------------------------------
drop policy if exists "stage_standings_public_read" on public.stage_standings;
create policy "stage_standings_public_read"
  on public.stage_standings for select
  using (true);

drop policy if exists "stage_standings_admin_all" on public.stage_standings;
create policy "stage_standings_admin_all"
  on public.stage_standings for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- EMAIL LOGS (strictly admin-only)
-- -----------------------------------------------------------------------------
drop policy if exists "email_logs_admin_select" on public.email_logs;
create policy "email_logs_admin_select"
  on public.email_logs for select
  using (public.is_admin());

drop policy if exists "email_logs_admin_all" on public.email_logs;
create policy "email_logs_admin_all"
  on public.email_logs for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- GRANTS on sanitized public views (safe non-PII columns only)
-- -----------------------------------------------------------------------------
grant select on public.public_tournament_summary to anon, authenticated;
grant select on public.public_teams to anon, authenticated;
grant select on public.public_standings to anon, authenticated;
grant select on public.public_matches to anon, authenticated;
