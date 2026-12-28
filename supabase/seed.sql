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
    { "title": "General & Eligibility", "items": ["[Placeholder — Add official eligibility & BGMI version rules here]"] },
    { "title": "Squad & Roster Rules", "items": ["[Placeholder — Add official roster lock, IGN/UID & substitute rules here]"] },
    { "title": "Match Format & Room Rules", "items": ["[Placeholder — Add map rotation, lobby join window & Room ID rules here]"] },
    { "title": "Scoring System", "items": ["[Placeholder — Add official placement points table & kill point value here]"] },
    { "title": "Fair Play & Disqualification", "items": ["[Placeholder — Add anti-cheat, device restriction, POV recording & dispute rules here]"] }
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
