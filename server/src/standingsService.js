import {
  TOURNAMENT_CONSTANTS,
  computeStageStandings,
  isStageLockedByNextStage,
  validateMatchEntriesComplete,
} from './tournamentLogic.js';

/**
 * Returns the exact list of confirmed teams eligible for a given stage.
 */
export async function getEligibleTeamsForStage(supabase, stage) {
  if (stage === 'GROUP_A' || stage === 'GROUP_B') {
    const groupLetter = stage === 'GROUP_A' ? 'A' : 'B';
    const { data, error } = await supabase
      .from('teams')
      .select('id, team_name, group_name, current_stage, status')
      .eq('status', 'confirmed')
      .eq('group_name', groupLetter)
      .order('team_name', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  if (stage === 'LCQ') {
    // Teams placed 7-17 in Group A & Group B (22 teams total)
    const { data: standings, error: stErr } = await supabase
      .from('stage_standings')
      .select('team_id, stage, qualification_status')
      .in('stage', ['GROUP_A', 'GROUP_B'])
      .eq('qualification_status', 'lcq');
    if (stErr) throw stErr;

    const lcqIds = (standings || []).map((s) => s.team_id);
    if (lcqIds.length === 0) return [];

    const { data: teams, error: tErr } = await supabase
      .from('teams')
      .select('id, team_name, group_name, current_stage, status')
      .eq('status', 'confirmed')
      .in('id', lcqIds)
      .order('team_name', { ascending: true });
    if (tErr) throw tErr;
    return teams || [];
  }

  if (stage === 'GRAND_FINALS') {
    // 12 direct finalists (top 6 Group A + top 6 Group B) + 4 LCQ qualifiers = 16 teams
    const { data: standings, error: stErr } = await supabase
      .from('stage_standings')
      .select('team_id, stage, qualification_status')
      .in('qualification_status', ['direct_finals', 'finals_from_lcq']);
    if (stErr) throw stErr;

    const finalIds = [...new Set((standings || []).map((s) => s.team_id))];
    if (finalIds.length === 0) return [];

    const { data: teams, error: tErr } = await supabase
      .from('teams')
      .select('id, team_name, group_name, current_stage, status')
      .eq('status', 'confirmed')
      .in('id', finalIds)
      .order('team_name', { ascending: true });
    if (tErr) throw tErr;
    return teams || [];
  }

  return [];
}

/**
 * Recalculates and persists standings for a stage, and propagates qualification
 * status to teams.current_stage when all 3 matches of that stage are saved.
 */
export async function recalculateStageStandings(supabase, stage) {
  const eligibleTeams = await getEligibleTeamsForStage(supabase, stage);

  const { data: stageMatches, error: mErr } = await supabase
    .from('matches')
    .select('id, stage, match_number, is_saved')
    .eq('stage', stage);
  if (mErr) throw mErr;

  const savedMatches = (stageMatches || []).filter((m) => m.is_saved);
  const savedMatchIds = savedMatches.map((m) => m.id);

  let savedScores = [];
  if (savedMatchIds.length > 0) {
    const { data: scoreRows, error: sErr } = await supabase
      .from('match_scores')
      .select('match_id, team_id, wwcd, kills, position_points, penalty')
      .in('match_id', savedMatchIds);
    if (sErr) throw sErr;
    savedScores = scoreRows || [];
  }

  const standings = computeStageStandings(stage, eligibleTeams, savedScores, savedMatches.length);

  // Replace standings snapshot for this stage cleanly
  const { error: delErr } = await supabase
    .from('stage_standings')
    .delete()
    .eq('stage', stage);
  if (delErr) throw delErr;

  if (standings.length > 0) {
    const rows = standings.map((s) => ({
      stage: s.stage,
      team_id: s.team_id,
      matches_played: s.matches_played,
      wwcd: s.wwcd,
      kills: s.kills,
      position_points: s.position_points,
      penalty: s.penalty,
      total_points: s.total_points,
      rank: s.rank,
      qualification_status: s.qualification_status,
      is_provisional: s.is_provisional,
      updated_at: new Date().toISOString(),
    }));

    const { error: insErr } = await supabase.from('stage_standings').insert(rows);
    if (insErr) throw insErr;
  }

  // Propagate qualification ONLY when stage completes all 3 matches
  if (savedMatches.length >= TOURNAMENT_CONSTANTS.MATCHES_PER_STAGE && standings.length > 0) {
    if (stage === 'GROUP_A' || stage === 'GROUP_B') {
      const directIds = standings
        .filter((s) => s.qualification_status === 'direct_finals')
        .map((s) => s.team_id);
      const lcqIds = standings
        .filter((s) => s.qualification_status === 'lcq')
        .map((s) => s.team_id);

      if (directIds.length > 0) {
        await supabase.from('teams').update({ current_stage: 'grand_finals' }).in('id', directIds);
      }
      if (lcqIds.length > 0) {
        await supabase.from('teams').update({ current_stage: 'lcq' }).in('id', lcqIds);
      }
    } else if (stage === 'LCQ') {
      const qualifiedIds = standings
        .filter((s) => s.qualification_status === 'finals_from_lcq')
        .map((s) => s.team_id);
      const elimIds = standings
        .filter((s) => s.qualification_status === 'eliminated')
        .map((s) => s.team_id);

      if (qualifiedIds.length > 0) {
        await supabase.from('teams').update({ current_stage: 'grand_finals' }).in('id', qualifiedIds);
      }
      if (elimIds.length > 0) {
        await supabase.from('teams').update({ current_stage: 'eliminated' }).in('id', elimIds);
      }
    }
  } else if (stage === 'GROUP_A' || stage === 'GROUP_B') {
    // Still in progress: keep eligible teams on group_stage (unless locked later)
    const ids = eligibleTeams.map((t) => t.id);
    if (ids.length > 0) {
      await supabase
        .from('teams')
        .update({ current_stage: 'group_stage' })
        .in('id', ids)
        .neq('current_stage', 'eliminated');
    }
  }

  return standings;
}

/**
 * Saves or edits a match's scores with strict completeness and stage-lock checks.
 */
export async function saveMatchScores({ supabase, adminUserId, stage, matchNumber, mapName, scheduledTime, entries }) {
  const { data: allMatches, error: mErr } = await supabase
    .from('matches')
    .select('*');
  if (mErr) throw mErr;

  if (isStageLockedByNextStage(stage, allMatches || [])) {
    const err = new Error('STAGE_LOCKED');
    err.status = 409;
    err.userMessage = `${stage} is locked because the next stage already has saved scores.`;
    throw err;
  }

  const targetMatch = (allMatches || []).find((m) => m.stage === stage && m.match_number === matchNumber);
  if (!targetMatch) {
    const err = new Error('MATCH_NOT_FOUND');
    err.status = 404;
    err.userMessage = 'Match record not found.';
    throw err;
  }

  const eligibleTeams = await getEligibleTeamsForStage(supabase, stage);
  if (eligibleTeams.length === 0) {
    const err = new Error('NO_ELIGIBLE_TEAMS');
    err.status = 400;
    err.userMessage = `No eligible teams are assigned to ${stage} yet.`;
    throw err;
  }

  const validation = validateMatchEntriesComplete(
    eligibleTeams.map((t) => t.id),
    entries,
  );
  if (!validation.valid) {
    const err = new Error('INCOMPLETE_ENTRIES');
    err.status = 400;
    err.userMessage = validation.message;
    throw err;
  }

  // Upsert every team's score (total_points is generated automatically in PostgreSQL)
  const rows = entries.map((e) => ({
    match_id: targetMatch.id,
    team_id: e.teamId,
    wwcd: Boolean(e.wwcd),
    kills: e.kills,
    position_points: e.positionPoints,
    penalty: Number(e.penalty) || 0,
    penalty_notes: e.penaltyNotes || null,
    updated_at: new Date().toISOString(),
  }));

  const { error: upsertErr } = await supabase
    .from('match_scores')
    .upsert(rows, { onConflict: 'match_id,team_id' });
  if (upsertErr) throw upsertErr;

  const matchUpdate = {
    is_saved: true,
    saved_at: new Date().toISOString(),
    saved_by: adminUserId,
  };
  if (mapName !== undefined) matchUpdate.map_name = mapName || 'TBD';
  if (scheduledTime !== undefined) matchUpdate.scheduled_time = scheduledTime || 'TBD';

  const { error: updMatchErr } = await supabase
    .from('matches')
    .update(matchUpdate)
    .eq('id', targetMatch.id);
  if (updMatchErr) throw updMatchErr;

  // Lock previous stages once LCQ or GRAND_FINALS gets scores saved
  if (stage === 'LCQ') {
    await supabase
      .from('matches')
      .update({ is_locked: true })
      .in('stage', ['GROUP_A', 'GROUP_B']);
  } else if (stage === 'GRAND_FINALS') {
    await supabase
      .from('matches')
      .update({ is_locked: true })
      .in('stage', ['GROUP_A', 'GROUP_B', 'LCQ']);
  }

  const standings = await recalculateStageStandings(supabase, stage);

  // If Group Stage finished, ensure LCQ standings rows initialize cleanly for the 22 teams
  if (stage === 'GROUP_A' || stage === 'GROUP_B') {
    const { data: refreshedMatches } = await supabase.from('matches').select('stage, is_saved');
    const aDone = (refreshedMatches || []).filter((m) => m.stage === 'GROUP_A' && m.is_saved).length === 3;
    const bDone = (refreshedMatches || []).filter((m) => m.stage === 'GROUP_B' && m.is_saved).length === 3;
    if (aDone && bDone) {
      await recalculateStageStandings(supabase, 'LCQ');
    }
  } else if (stage === 'LCQ') {
    const { data: refreshedMatches } = await supabase.from('matches').select('stage, is_saved');
    const lcqDone = (refreshedMatches || []).filter((m) => m.stage === 'LCQ' && m.is_saved).length === 3;
    if (lcqDone) {
      await recalculateStageStandings(supabase, 'GRAND_FINALS');
    }
  }

  return standings;
}
