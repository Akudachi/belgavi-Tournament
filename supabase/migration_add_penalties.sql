-- =============================================================================
-- BELGAVI BATTLEGROUNDS — MIGRATION: ADD PENALTY SUPPORT TO EXISTING DB
-- Run this once in Supabase -> SQL Editor on your live project.
-- Safe & idempotent: preserves all existing teams, players, matches, & scores.
-- Formula: total_points = kills + position_points - penalty
-- =============================================================================

-- 1. Add penalty & penalty_notes to match_scores
alter table public.match_scores
  add column if not exists penalty integer not null default 0 check (penalty >= 0 and penalty <= 200);

alter table public.match_scores
  add column if not exists penalty_notes text;

-- 2. Replace generated total_points column to subtract penalty
alter table public.match_scores drop column if exists total_points;
alter table public.match_scores
  add column total_points integer generated always as (kills + position_points - penalty) stored;

-- 3. Add penalty sum to stage_standings
alter table public.stage_standings
  add column if not exists penalty integer not null default 0;

-- 4. Drop & recreate public_standings view so penalty column is exposed
drop view if exists public.public_standings;
create view public.public_standings as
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

grant select on public.public_standings to anon, authenticated;

-- 5. Update official rule book sections in tournament_settings
update public.tournament_settings
set rules_sections = '[
  { "title": "1. Tournament Details", "items": ["34 teams, ₹300 entry fee per team, ₹6,000 prize pool (1st ₹3,000, 2nd ₹1,800, 3rd ₹1,200).", "Last date to register: 13 January 2027, 11:59 PM IST.", "Group Stage: 22 Jan 2027 | LCQ: 23 Jan 2027 | Grand Finals: 24 Jan 2027."] },
  { "title": "2. Registration", "items": ["The leader registers on the website with team name, phone number, and IGN and UID of 4 players; 1 additional player is optional.", "Pay ₹300 using the QR code and enter the 12-digit UTR number.", "A slot is confirmed only after the organisers verify the payment."] },
  { "title": "3. Format", "items": ["Group A: 17 teams, 3 matches — Top 6 to Finals, 11 to LCQ.", "Group B: 17 teams, 3 matches — Top 6 to Finals, 11 to LCQ.", "LCQ: 22 teams, 3 matches — Top 4 to Finals.", "Grand Finals: 16 teams, 3 matches — Top 3 win prizes. Points do not carry over to the Grand Finals."] },
  { "title": "4. Points System", "items": ["1 kill = 1 point. Placements: 1st=10, 2nd=6, 3rd=5, 4th=4, 5th=3, 6th=2, 7th=1, 8th and below=0.", "Total = kill points + position points − penalties. A stage table adds all 3 matches.", "Ties: WWCD, then position points, then kill points."] },
  { "title": "5. Room Details", "items": ["Room ID and password are sent on WhatsApp to confirmed teams only.", "Do not share them outside your team."] },
  { "title": "6. Banned Items and Penalties", "items": ["Self-aid kit (desert camouflage): −10 pts", "Self-aid kit (green camouflage): −20 pts", "Mortar: −15 pts", "Rocket launcher: −15 pts", "Other prohibited gun, feature or illegal advantage: −5 pts"] },
  { "title": "7. Hacking and Cheating", "items": ["Hacks, cheats and unauthorised third-party apps are prohibited.", "A team with a player caught cheating is disqualified and gets no prize, even if it has won."] },
  { "title": "8. Complaints", "items": ["Proof is required: POV, screenshot or video, and the accused player''s name.", "False allegations without proof are prohibited.", "The organisers will investigate every complaint."] },
  { "title": "9. Result Screenshots (Mandatory)", "items": ["Send your kills and placement screenshot for each match, the same night and before the points table is released. Next-morning screenshots are not accepted.", "A team that does not submit on time is left out of the points table and is not eligible for a prize, even if it has won.", "If the lobby screen shows a wrong rank, tap Share and send the detailed summary screen."] },
  { "title": "10. Final Decision", "items": ["The organisers'' decision is final in all disputes."] }
]'::jsonb,
updated_at = now()
where id = 1;
