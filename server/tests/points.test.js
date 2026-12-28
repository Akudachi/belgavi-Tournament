import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStageStandings,
  validateMatchEntriesComplete,
  isStageLockedByNextStage,
  getPlacementPoints,
  PENALTY_PRESETS,
  scoreEntrySchema,
} from '../src/tournamentLogic.js';

test('getPlacementPoints matches Official Rule Book (1st-7th = 10,6,5,4,3,2,1; 8th+ = 0)', () => {
  assert.equal(getPlacementPoints(1), 10);
  assert.equal(getPlacementPoints(2), 6);
  assert.equal(getPlacementPoints(3), 5);
  assert.equal(getPlacementPoints(4), 4);
  assert.equal(getPlacementPoints(5), 3);
  assert.equal(getPlacementPoints(6), 2);
  assert.equal(getPlacementPoints(7), 1);
  assert.equal(getPlacementPoints(8), 0);
  assert.equal(getPlacementPoints(17), 0);
});

test('PENALTY_PRESETS match Official Rule Book exact deductions', () => {
  const byId = Object.fromEntries(PENALTY_PRESETS.map((p) => [p.id, p.points]));
  assert.equal(byId.self_aid_desert, 10);
  assert.equal(byId.self_aid_green, 20);
  assert.equal(byId.mortar, 15);
  assert.equal(byId.rocket_launcher, 15);
  assert.equal(byId.other_illegal, 5);
});

test('computeStageStandings calculates kills + position - penalty and allows negative totals', () => {
  const teams = [
    { id: 't1', team_name: 'CleanSquad' },
    { id: 't2', team_name: 'DesertSelfAid' },
    { id: 't3', team_name: 'GreenSelfAid' },
    { id: 't4', team_name: 'MortarUser' },
  ];

  const scores = [
    { team_id: 't1', wwcd: true, kills: 8, position_points: 10, penalty: 0 },     // 18
    { team_id: 't2', wwcd: false, kills: 10, position_points: 6, penalty: 10 },   // 6
    { team_id: 't3', wwcd: false, kills: 2, position_points: 0, penalty: 20 },    // -18
    { team_id: 't4', wwcd: false, kills: 15, position_points: 5, penalty: 15 },   // 5
  ];

  const standings = computeStageStandings('GROUP_A', teams, scores, 1);
  assert.equal(standings[0].team_id, 't1');
  assert.equal(standings[0].total_points, 18);
  assert.equal(standings[1].team_id, 't2');
  assert.equal(standings[1].total_points, 6);
  assert.equal(standings[1].penalty, 10);
  assert.equal(standings[2].team_id, 't4');
  assert.equal(standings[2].total_points, 5);
  assert.equal(standings[3].team_id, 't3');
  assert.equal(standings[3].total_points, -18);
});

test('computeStageStandings applies exact tie-break order (total -> WWCD -> position -> kills)', () => {
  const teams = [
    { id: 't1', team_name: 'Alpha' },
    { id: 't2', team_name: 'Beta' },
    { id: 't3', team_name: 'Gamma' },
    { id: 't4', team_name: 'Delta' },
  ];

  const scores = [
    { team_id: 't1', wwcd: true, kills: 10, position_points: 10, penalty: 0 },
    { team_id: 't2', wwcd: false, kills: 10, position_points: 10, penalty: 0 },
    { team_id: 't3', wwcd: false, kills: 14, position_points: 6, penalty: 0 },
    { team_id: 't4', wwcd: false, kills: 14, position_points: 6, penalty: 0 },
  ];

  const provisional = computeStageStandings('GROUP_A', teams, scores, 1);
  assert.equal(provisional[0].is_provisional, true);
  assert.equal(provisional[0].team_id, 't1'); // WWCD wins
  assert.equal(provisional[1].team_id, 't2'); // Higher position pts wins
  assert.equal(provisional[2].team_id, 't4'); // Alphabetical Delta < Gamma
  assert.equal(provisional[3].team_id, 't3');

  const finalTable = computeStageStandings('GROUP_A', teams, scores, 3);
  assert.equal(finalTable[0].is_provisional, false);
});

test('scoreEntrySchema validates max 10 position points and non-negative penalty', () => {
  const valid = scoreEntrySchema.safeParse({
    teamId: '00000000-0000-4000-8000-000000000001',
    wwcd: true,
    kills: 12,
    positionPoints: 10,
    penalty: 15,
    penaltyNotes: 'Mortar',
  });
  assert.equal(valid.success, true);

  const invalidPos = scoreEntrySchema.safeParse({
    teamId: '00000000-0000-4000-8000-000000000001',
    wwcd: false,
    kills: 5,
    positionPoints: 15,
    penalty: 0,
  });
  assert.equal(invalidPos.success, false);
});

test('Group Stage marks top 6 direct_finals and remaining 11 lcq; LCQ marks top 4 finals_from_lcq and rest eliminated', () => {
  const groupTeams = Array.from({ length: 17 }, (_, i) => ({
    id: `g-${i + 1}`,
    team_name: `Team ${String(i + 1).padStart(2, '0')}`,
  }));
  const groupScores = groupTeams.map((t, i) => ({
    team_id: t.id,
    wwcd: i === 0,
    kills: 17 - i,
    position_points: i === 0 ? 10 : 4,
    penalty: 0,
  }));

  const groupStandings = computeStageStandings('GROUP_A', groupTeams, groupScores, 3);
  assert.equal(groupStandings.filter((s) => s.qualification_status === 'direct_finals').length, 6);
  assert.equal(groupStandings.filter((s) => s.qualification_status === 'lcq').length, 11);

  const lcqTeams = Array.from({ length: 22 }, (_, i) => ({
    id: `l-${i + 1}`,
    team_name: `LCQ ${String(i + 1).padStart(2, '0')}`,
  }));
  const lcqScores = lcqTeams.map((t, i) => ({
    team_id: t.id,
    wwcd: i === 0,
    kills: 22 - i,
    position_points: 5,
    penalty: 0,
  }));

  const lcqStandings = computeStageStandings('LCQ', lcqTeams, lcqScores, 3);
  assert.equal(lcqStandings.filter((s) => s.qualification_status === 'finals_from_lcq').length, 4);
  assert.equal(lcqStandings.filter((s) => s.qualification_status === 'eliminated').length, 18);
});

test('Grand Finals highlights top 3 as champion, runner_up, and third_place', () => {
  const finalsTeams = Array.from({ length: 16 }, (_, i) => ({
    id: `f-${i + 1}`,
    team_name: `Finalist ${i + 1}`,
  }));
  const scores = finalsTeams.map((t, i) => ({
    team_id: t.id,
    wwcd: i === 0,
    kills: 16 - i,
    position_points: i === 0 ? 10 : 3,
    penalty: 0,
  }));

  const standings = computeStageStandings('GRAND_FINALS', finalsTeams, scores, 3);
  assert.equal(standings[0].qualification_status, 'champion');
  assert.equal(standings[1].qualification_status, 'runner_up');
  assert.equal(standings[2].qualification_status, 'third_place');
  assert.equal(standings[3].qualification_status, 'active');
  assert.equal(standings[0].is_provisional, false);
});

test('validateMatchEntriesComplete and isStageLockedByNextStage enforce invariants', () => {
  const eligible = ['t1', 't2', 't3'];
  assert.equal(validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }]).valid, false);
  assert.equal(validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }, { teamId: 't3' }]).valid, true);

  const lcqStarted = [
    { stage: 'GROUP_A', is_saved: true },
    { stage: 'LCQ', is_saved: true },
    { stage: 'GRAND_FINALS', is_saved: false },
  ];
  assert.equal(isStageLockedByNextStage('GROUP_A', lcqStarted), true);
  assert.equal(isStageLockedByNextStage('GROUP_B', lcqStarted), true);
  assert.equal(isStageLockedByNextStage('LCQ', lcqStarted), false);

  const finalsStarted = [{ stage: 'LCQ', is_saved: true }, { stage: 'GRAND_FINALS', is_saved: true }];
  assert.equal(isStageLockedByNextStage('LCQ', finalsStarted), true);
  assert.equal(isStageLockedByNextStage('GRAND_FINALS', finalsStarted), false);
});
