-- =============================================================================
-- BELGAVI BATTLEGROUNDS — MIGRATION: BGMI ROOM SLOT ASSIGNMENT (SLOTS 3–24)
-- Slots 1, 2, and 25 are excluded (reserved/overflow).
-- Available slots pool: 3..24 (22 slots total — fits 17/group & 22 LCQ cleanly).
-- Safe & idempotent: preserves all existing data.
-- =============================================================================

alter table public.teams
  add column if not exists room_slot integer
    check (room_slot is null or room_slot between 3 and 24);

-- Prevent duplicate room slots within the same group
create unique index if not exists teams_unique_group_room_slot_idx
  on public.teams (group_name, room_slot)
  where status = 'confirmed' and group_name is not null and room_slot is not null;

-- Expose room_slot (NOT phone/UID/UTR!) on sanitized public_teams view
drop view if exists public.public_teams;
create view public.public_teams as
select
  id,
  team_name,
  group_name,
  room_slot,
  status,
  current_stage
from public.teams
where status = 'confirmed';

grant select on public.public_teams to anon, authenticated;
