import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStageStandings,
  validateMatchEntriesComplete,
  isStageLockedByNextStage,
} from '../src/tournamentLogic.js';

test('computeStageStandings calculates totals and applies exact tie-break order (total -> WWCD -> position -> kills)', () => {
  const teams = [
    { id: 't1', team_name: 'Alpha' },
    { id: 't2', team_name: 'Beta' },
    { id: 't3', team_name: 'Gamma' },
    { id: 't4', team_name: 'Delta' },
  ];

  // All tied at 20 total points to test every tie-breaker cleanly:
  // t1: 1 WWCD, 10 pos, 10 kills -> #1 (highest WWCD)
  // t2: 0 WWCD, 12 pos, 8 kills  -> #2 (higher position points than t3)
  // t3: 0 WWCD, 8 pos, 12 kills  -> #3 (same total & WWCD as t2, lower pos)
  // t4: 0 WWCD, 8 pos, 12 kills  -> #4 (identical stats to t3, alphabetical Delta < Gamma -> Delta #3, Gamma #4)
  const scores = [
    { team_id: 't1', wwcd: true, kills: 10, position_points: 10 },
    { team_id: 't2', wwcd: false, kills: 8, position_points: 12 },
    { team_id: 't3', wwcd: false, kills: 12, position_points: 8 },
    { team_id: 't4', wwcd: false, kills: 12, position_points: 8 },
  ];

  const provisional = computeStageStandings('GROUP_A', teams, scores, 1);
  assert.equal(provisional[0].is_provisional, true);
  assert.equal(provisional[0].team_id, 't1');
  assert.equal(provisional[0].total_points, 20);
  assert.equal(provisional[1].team_id, 't2');
  assert.equal(provisional[2].team_id, 't4');
  assert.equal(provisional[3].team_id, 't3');

  const finalTable = computeStageStandings('GROUP_A', teams, scores, 3);
  assert.equal(finalTable[0].is_provisional, false);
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
    position_points: 10,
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
    position_points: 10,
  }));

  const standings = computeStageStandings('GRAND_FINALS', finalsTeams, scores, 3);
  assert.equal(standings[0].qualification_status, 'champion');
  assert.equal(standings[1].qualification_status, 'runner_up');
  assert.equal(standings[2].qualification_status, 'third_place');
  assert.equal(standings[3].qualification_status, 'active');
  assert.equal(standings[0].is_provisional, false);
});

test('validateMatchEntriesComplete rejects missing, duplicate, or unexpected teams', () => {
  const eligible = ['t1', 't2', 't3'];

  assert.equal(
    validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }]).valid,
    false,
  );
  assert.equal(
    validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }, { teamId: 't2' }]).valid,
    false,
  );
  assert.equal(
    validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }, { teamId: 't9' }]).valid,
    false,
  );
  assert.equal(
    validateMatchEntriesComplete(eligible, [{ teamId: 't1' }, { teamId: 't2' }, { teamId: 't3' }]).valid,
    true,
  );
});

test('isStageLockedByNextStage locks groups once LCQ has scores and locks LCQ once Finals has scores', () => {
  const onlyGroups = [{ stage: 'GROUP_A', is_saved: true }, { stage: 'LCQ', is_saved: false }];
  assert.equal(isStageLockedByNextStage('GROUP_A', onlyGroups), false);
  assert.equal(isStageLockedByNextStage('LCQ', onlyGroups), false);

  const lcqStarted = [{ stage: 'GROUP_A', is_saved: true }, { stage: 'LCQ', is_saved: true }, { stage: 'GRAND_FINALS', is_saved: false }];
  assert.equal(isStageLockedByNextStage('GROUP_A', lcqStarted), true);
  assert.equal(isStageLockedByNextStage('GROUP_B', lcqStarted), true);
  assert.equal(isStageLockedByNextStage('LCQ', lcqStarted), false);

  const finalsStarted = [{ stage: 'LCQ', is_saved: true }, { stage: 'GRAND_FINALS', is_saved: true }];
  assert.equal(isStageLockedByNextStage('LCQ', finalsStarted), true);
  assert.equal(isStageLockedByNextStage('GRAND_FINALS', finalsStarted), false);
});
