-- =============================================================================
-- BELGAVI BATTLEGROUNDS — INITIAL SEED DATA
-- Uses PLACEHOLDERS for rules and match timings (never invented values).
-- =============================================================================

insert into public.tournament_settings (
  id,
  name,
  organiser,
  max_teams,
  entry_fee_inr,
  prize_pool_inr,
  registration_closes_at,
  group_stage_date,
  lcq_date,
  finals_date,
  group_a_size,
  group_b_size,
  groups_locked,
  match_timings,
  rules_sections
)
values (
  1,
  'Belgavi Battlegrounds',
  'Team Farretic Esports',
  34,
  300,
  6000,
  '2027-01-13T23:59:59+05:30',
  '22 Jan 2027',
  '23 Jan 2027',
  '24 Jan 2027',
  17,
  17,
  false,
  '[
    { "stage": "GROUP_A", "label": "Group Stage — Group A", "date": "22 Jan 2027", "time": "TBD (Placeholder — organiser will announce)", "matches": 3 },
    { "stage": "GROUP_B", "label": "Group Stage — Group B", "date": "22 Jan 2027", "time": "TBD (Placeholder — organiser will announce)", "matches": 3 },
    { "stage": "LCQ", "label": "Last Chance Qualifiers (LCQ)", "date": "23 Jan 2027", "time": "TBD (Placeholder — organiser will announce)", "matches": 3 },
    { "stage": "GRAND_FINALS", "label": "Grand Finals", "date": "24 Jan 2027", "time": "TBD (Placeholder — organiser will announce)", "matches": 3 }
  ]'::jsonb,
  '[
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
  ]'::jsonb
)
on conflict (id) do nothing;

-- Seed the 12 match rows (3 per stage) with placeholder map/time
insert into public.matches (stage, match_number, map_name, scheduled_time, is_saved, is_locked)
values
  ('GROUP_A', 1, 'TBD', 'TBD', false, false),
  ('GROUP_A', 2, 'TBD', 'TBD', false, false),
  ('GROUP_A', 3, 'TBD', 'TBD', false, false),
  ('GROUP_B', 1, 'TBD', 'TBD', false, false),
  ('GROUP_B', 2, 'TBD', 'TBD', false, false),
  ('GROUP_B', 3, 'TBD', 'TBD', false, false),
  ('LCQ', 1, 'TBD', 'TBD', false, false),
  ('LCQ', 2, 'TBD', 'TBD', false, false),
  ('LCQ', 3, 'TBD', 'TBD', false, false),
  ('GRAND_FINALS', 1, 'TBD', 'TBD', false, false),
  ('GRAND_FINALS', 2, 'TBD', 'TBD', false, false),
  ('GRAND_FINALS', 3, 'TBD', 'TBD', false, false)
on conflict (stage, match_number) do nothing;
