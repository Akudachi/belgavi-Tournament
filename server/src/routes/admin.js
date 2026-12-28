import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireAdmin } from '../auth.js';
import { getSupabaseAdmin } from '../supabase.js';
import {
  TOURNAMENT_CONSTANTS,
  AVAILABLE_ROOM_SLOTS,
  assignGroupsRandomly,
  assignRoomSlots,
  assignAlphabeticalStageSlots,
  buildGroupCsv,
  buildStageSlotCsv,
  saveMatchScoresSchema,
} from '../tournamentLogic.js';
import { sendAndLogTournamentEmail, retryEmailLog } from '../emailService.js';
import { getEligibleTeamsForStage, saveMatchScores } from '../standingsService.js';

const router = Router();

// Every route under /api/admin requires verified Google auth + profiles.role === 'admin'
router.use(requireAuth, requireAdmin);

/**
 * GET /api/admin/overview
 * Counts of total, pending, confirmed, rejected, and slots left + settings.
 */
router.get('/overview', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const [{ data: settings }, { data: teams }, { count: failedEmails }, { data: visitorStats }] = await Promise.all([
      supabase.from('tournament_settings').select('*').eq('id', 1).single(),
      supabase.from('teams').select('id, status, group_name'),
      supabase.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
      supabase.rpc('get_site_visit_stats'),
    ]);

    const list = teams || [];
    const total = list.length;
    const pending = list.filter((t) => t.status === 'pending').length;
    const confirmed = list.filter((t) => t.status === 'confirmed').length;
    const rejected = list.filter((t) => t.status === 'rejected').length;
    const slotsHeld = pending + confirmed;
    const maxTeams = settings?.max_teams ?? TOURNAMENT_CONSTANTS.MAX_TEAMS;
    const slotsLeft = Math.max(0, maxTeams - slotsHeld);
    const groupACount = list.filter((t) => t.status === 'confirmed' && t.group_name === 'A').length;
    const groupBCount = list.filter((t) => t.status === 'confirmed' && t.group_name === 'B').length;

    return res.json({
      counts: {
        total,
        pending,
        confirmed,
        rejected,
        slotsHeld,
        slotsLeft,
        maxTeams,
        groupACount,
        groupBCount,
        failedEmails: failedEmails ?? 0,
      },
      visitorStats: visitorStats || { total_visits: 0, unique_visitors: 0, today_visits: 0 },
      settings,
    });
  } catch (err) {
    console.error('[admin/overview] error:', err.message);
    return res.status(500).json({ error: 'OVERVIEW_FAILED', message: 'Failed to load admin overview.' });
  }
});

/**
 * GET /api/admin/teams?search=&status=&group=
 * Full team list including private phone, UTR, email, and players (admin ONLY).
 */
router.get('/teams', async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const search = String(req.query.search || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const group = String(req.query.group || '').trim();

    let query = supabase
      .from('teams')
      .select('id, captain_name, captain_email, leader_phone, team_name, utr, status, rejection_reason, group_name, room_slot, current_stage, created_at, updated_at, players(id, slot_number, is_substitute, ign, uid)')
      .order('created_at', { ascending: false });

    if (['pending', 'confirmed', 'rejected'].includes(status)) {
      query = query.eq('status', status);
    }
    if (['A', 'B'].includes(group)) {
      query = query.eq('group_name', group);
    }

    const { data, error } = await query;
    if (error) throw error;

    let teams = (data || []).map((t) => ({
      ...t,
      players: (t.players || []).sort((a, b) => a.slot_number - b.slot_number),
    }));

    if (search) {
      teams = teams.filter((t) => {
        const hay = [
          t.team_name,
          t.captain_name,
          t.captain_email,
          t.leader_phone,
          t.utr,
          ...t.players.map((p) => `${p.ign} ${p.uid}`),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(search);
      });
    }

    return res.json({ teams });
  } catch (err) {
    console.error('[admin/teams] error:', err.message);
    return res.status(500).json({ error: 'TEAMS_LOAD_FAILED', message: 'Failed to load teams.' });
  }
});

/**
 * POST /api/admin/teams/:id/confirm
 */
router.post('/teams/:id/confirm', async (req, res) => {
  try {
    const teamId = req.params.id;
    const supabase = getSupabaseAdmin();

    const { data: team, error: findErr } = await supabase
      .from('teams')
      .select('*')
      .eq('id', teamId)
      .single();
    if (findErr || !team) {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND', message: 'Team not found.' });
    }

    const { data: updated, error: updErr } = await supabase
      .from('teams')
      .update({
        status: 'confirmed',
        rejection_reason: null,
        current_stage: team.current_stage === 'pending_verification' || team.current_stage === 'rejected'
          ? 'group_stage'
          : team.current_stage,
        reviewed_by: req.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', teamId)
      .select()
      .single();

    if (updErr) throw updErr;

    const emailLog = await sendAndLogTournamentEmail({
      supabase,
      teamId: updated.id,
      recipientEmail: updated.captain_email,
      eventType: 'team_confirmed',
      payload: {
        teamName: updated.team_name,
        captainName: updated.captain_name,
      },
    });

    return res.json({ team: updated, emailLog });
  } catch (err) {
    console.error('[admin/confirm] error:', err.message);
    return res.status(500).json({ error: 'CONFIRM_FAILED', message: 'Could not confirm team.' });
  }
});

/**
 * POST /api/admin/teams/:id/reject
 */
router.post('/teams/:id/reject', async (req, res) => {
  try {
    const schema = z.object({
      reason: z.string().trim().min(5, 'Provide a clear rejection reason (at least 5 characters)').max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_REASON', message: parsed.error.issues[0]?.message });
    }

    const teamId = req.params.id;
    const supabase = getSupabaseAdmin();

    const { data: settings } = await supabase
      .from('tournament_settings')
      .select('groups_locked')
      .eq('id', 1)
      .single();

    const { data: updated, error: updErr } = await supabase
      .from('teams')
      .update({
        status: 'rejected',
        rejection_reason: parsed.data.reason,
        group_name: settings?.groups_locked ? undefined : null,
        room_slot: settings?.groups_locked ? undefined : null,
        current_stage: 'rejected',
        reviewed_by: req.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', teamId)
      .select()
      .single();

    if (updErr || !updated) {
      return res.status(404).json({ error: 'TEAM_NOT_FOUND', message: 'Team not found.' });
    }

    const emailLog = await sendAndLogTournamentEmail({
      supabase,
      teamId: updated.id,
      recipientEmail: updated.captain_email,
      eventType: 'team_rejected',
      payload: {
        teamName: updated.team_name,
        captainName: updated.captain_name,
        reason: parsed.data.reason,
      },
    });

    return res.json({ team: updated, emailLog });
  } catch (err) {
    console.error('[admin/reject] error:', err.message);
    return res.status(500).json({ error: 'REJECT_FAILED', message: 'Could not reject team.' });
  }
});

/**
 * POST /api/admin/groups/assign-manual
 * Manually assign a confirmed team to Group A, Group B, or null (if not locked).
 */
router.post('/groups/assign-manual', async (req, res) => {
  try {
    const schema = z.object({
      teamId: z.string().uuid(),
      groupName: z.enum(['A', 'B']).nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Invalid team or group.' });
    }

    const supabase = getSupabaseAdmin();
    const { data: settings } = await supabase.from('tournament_settings').select('groups_locked, group_a_size, group_b_size').eq('id', 1).single();
    if (settings?.groups_locked) {
      return res.status(409).json({ error: 'GROUPS_LOCKED', message: 'Groups are locked and cannot be modified.' });
    }

    const { data: team } = await supabase.from('teams').select('id, status, group_name').eq('id', parsed.data.teamId).single();
    if (!team || team.status !== 'confirmed') {
      return res.status(400).json({ error: 'NOT_CONFIRMED', message: 'Only confirmed teams can be assigned to a group.' });
    }

    if (parsed.data.groupName) {
      const cap = parsed.data.groupName === 'A' ? (settings?.group_a_size ?? 17) : (settings?.group_b_size ?? 17);
      const { count } = await supabase
        .from('teams')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'confirmed')
        .eq('group_name', parsed.data.groupName)
        .neq('id', team.id);

      if ((count ?? 0) >= cap) {
        return res.status(409).json({
          error: 'GROUP_FULL',
          message: `Group ${parsed.data.groupName} already has ${cap} teams.`,
        });
      }
    }

    const { data: updated, error } = await supabase
      .from('teams')
      .update({
        group_name: parsed.data.groupName,
        room_slot: team.group_name !== parsed.data.groupName ? null : undefined,
      })
      .eq('id', team.id)
      .select()
      .single();
    if (error) throw error;

    return res.json({ team: updated });
  } catch (err) {
    console.error('[admin/groups/assign-manual] error:', err.message);
    return res.status(500).json({ error: 'ASSIGN_FAILED', message: 'Failed to assign group.' });
  }
});

/**
 * POST /api/admin/groups/auto-assign
 * Randomly splits confirmed teams evenly into Group A (17) and Group B (17).
 */
router.post('/groups/auto-assign', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: settings } = await supabase.from('tournament_settings').select('groups_locked, group_a_size').eq('id', 1).single();
    if (settings?.groups_locked) {
      return res.status(409).json({ error: 'GROUPS_LOCKED', message: 'Groups are locked and cannot be reassigned.' });
    }

    const groupSize = settings?.group_a_size ?? TOURNAMENT_CONSTANTS.GROUP_SIZE;
    const { data: confirmedTeams, error } = await supabase
      .from('teams')
      .select('id')
      .eq('status', 'confirmed');
    if (error) throw error;

    if (!confirmedTeams || confirmedTeams.length !== groupSize * 2) {
      return res.status(400).json({
        error: 'NEED_EXACT_CONFIRMED_COUNT',
        message: `Auto-assign requires exactly ${groupSize * 2} confirmed teams (currently ${confirmedTeams?.length || 0}).`,
      });
    }

    const { groupA, groupB } = assignGroupsRandomly(
      confirmedTeams.map((t) => t.id),
      groupSize,
    );

    const [{ error: errA }, { error: errB }] = await Promise.all([
      supabase.from('teams').update({ group_name: 'A', room_slot: null, current_stage: 'group_stage' }).in('id', groupA),
      supabase.from('teams').update({ group_name: 'B', room_slot: null, current_stage: 'group_stage' }).in('id', groupB),
    ]);

    if (errA || errB) throw errA || errB;

    return res.json({ message: 'Groups A and B randomly assigned (17 each). Now assign BGMI room slots (3–24).', groupACount: groupA.length, groupBCount: groupB.length });
  } catch (err) {
    console.error('[admin/groups/auto-assign] error:', err.message);
    return res.status(500).json({ error: 'AUTO_ASSIGN_FAILED', message: err.message });
  }
});

/**
 * POST /api/admin/groups/assign-slot
 * Manually assign a BGMI room slot (3–24; slots 1, 2, 25 excluded) to a team within its group.
 */
router.post('/groups/assign-slot', async (req, res) => {
  try {
    const schema = z.object({
      teamId: z.string().uuid(),
      roomSlot: z.number().int().min(3).max(24).nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'INVALID_SLOT',
        message: 'Choose a valid BGMI room slot between 3 and 24 (slots 1, 2, and 25 are excluded).',
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: team } = await supabase
      .from('teams')
      .select('id, status, group_name')
      .eq('id', parsed.data.teamId)
      .single();

    if (!team || team.status !== 'confirmed' || !team.group_name) {
      return res.status(400).json({
        error: 'GROUP_REQUIRED',
        message: 'Assign the team to Group A or Group B first before setting a room slot.',
      });
    }

    if (parsed.data.roomSlot !== null) {
      const { data: taken } = await supabase
        .from('teams')
        .select('id, team_name')
        .eq('status', 'confirmed')
        .eq('group_name', team.group_name)
        .eq('room_slot', parsed.data.roomSlot)
        .neq('id', team.id)
        .maybeSingle();

      if (taken) {
        return res.status(409).json({
          error: 'SLOT_ALREADY_TAKEN',
          message: `Slot ${parsed.data.roomSlot} in Group ${team.group_name} is already assigned to ${taken.team_name}.`,
        });
      }
    }

    const { data: updated, error } = await supabase
      .from('teams')
      .update({ room_slot: parsed.data.roomSlot })
      .eq('id', team.id)
      .select()
      .single();
    if (error) throw error;

    return res.json({ team: updated });
  } catch (err) {
    console.error('[admin/groups/assign-slot] error:', err.message);
    return res.status(500).json({ error: 'SLOT_ASSIGN_FAILED', message: 'Failed to update room slot.' });
  }
});

/**
 * POST /api/admin/groups/auto-assign-slots
 * Auto-assigns BGMI room slots (3–24, excluding 1, 2, 25) for Group A, Group B, or BOTH.
 */
router.post('/groups/auto-assign-slots', async (req, res) => {
  try {
    const schema = z.object({
      group: z.enum(['A', 'B', 'ALL']).default('ALL'),
      mode: z.enum(['sequential_random', 'random_spread', 'alphabetical']).default('sequential_random'),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Invalid slot assignment options.' });
    }

    const supabase = getSupabaseAdmin();
    const targetGroups = parsed.data.group === 'ALL' ? ['A', 'B'] : [parsed.data.group];
    const summary = {};

    for (const grp of targetGroups) {
      const { data: teams, error } = await supabase
        .from('teams')
        .select('id, team_name')
        .eq('status', 'confirmed')
        .eq('group_name', grp)
        .order('team_name', { ascending: true });
      if (error) throw error;

      if (!teams || teams.length === 0) {
        summary[grp] = 0;
        continue;
      }

      if (teams.length > AVAILABLE_ROOM_SLOTS.length) {
        return res.status(400).json({
          error: 'TOO_MANY_TEAMS',
          message: `Group ${grp} has ${teams.length} teams, exceeding the ${AVAILABLE_ROOM_SLOTS.length} available slots (3–24).`,
        });
      }

      // Clear existing slots for this group first so unique index never conflicts mid-update
      const { error: clearErr } = await supabase
        .from('teams')
        .update({ room_slot: null })
        .eq('status', 'confirmed')
        .eq('group_name', grp);
      if (clearErr) throw clearErr;

      const assignments = assignRoomSlots(
        teams.map((t) => t.id),
        parsed.data.mode,
      );

      for (const a of assignments) {
        const { error: uErr } = await supabase
          .from('teams')
          .update({ room_slot: a.roomSlot })
          .eq('id', a.teamId);
        if (uErr) throw uErr;
      }

      summary[grp] = assignments.length;
    }

    return res.json({
      message: `Assigned BGMI room slots (3–24, excluding 1, 2, 25) cleanly. Group(s): ${Object.entries(summary).map(([g, c]) => `${g}: ${c}`).join(', ')}.`,
      summary,
    });
  } catch (err) {
    console.error('[admin/groups/auto-assign-slots] error:', err.message);
    return res.status(500).json({ error: 'AUTO_SLOT_FAILED', message: err.message });
  }
});

/**
 * POST /api/admin/reset-registrations
 * DANGER: Clears past registrations, players, scores, standings, and email logs
 * while keeping admin profiles, tournament rules/timings, and the 12 match rows.
 * Requires exact confirmation string "RESET".
 */
router.post('/reset-registrations', async (req, res) => {
  try {
    const schema = z.object({
      confirmText: z.literal('RESET'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'CONFIRMATION_REQUIRED',
        message: 'Type RESET exactly to clear all past registrations.',
      });
    }

    const supabase = getSupabaseAdmin();

    // Delete in safe dependency order
    const { error: scErr } = await supabase.from('match_scores').delete().not('id', 'is', null);
    if (scErr) throw scErr;

    const { error: stErr } = await supabase.from('stage_standings').delete().not('team_id', 'is', null);
    if (stErr) throw stErr;

    const { error: elErr } = await supabase.from('email_logs').delete().not('id', 'is', null);
    if (elErr) throw elErr;

    const { error: plErr } = await supabase.from('players').delete().not('id', 'is', null);
    if (plErr) throw plErr;

    const { error: tmErr } = await supabase.from('teams').delete().not('id', 'is', null);
    if (tmErr) throw tmErr;

    const { error: mtErr } = await supabase
      .from('matches')
      .update({ is_saved: false, is_locked: false, saved_at: null, saved_by: null })
      .not('id', 'is', null);
    if (mtErr) throw mtErr;

    const { error: setErr } = await supabase
      .from('tournament_settings')
      .update({ groups_locked: false, groups_locked_at: null, updated_at: new Date().toISOString() })
      .eq('id', 1);
    if (setErr) throw setErr;

    return res.json({
      message: 'All past registrations, scores, standings, and email logs have been cleared. Slots reset to 34 / 34.',
    });
  } catch (err) {
    console.error('[admin/reset-registrations] error:', err.message);
    return res.status(500).json({ error: 'RESET_FAILED', message: 'Failed to reset registrations.' });
  }
});

/**
 * POST /api/admin/groups/lock
 * Permanently locks Group A and Group B assignments.
 */
router.post('/groups/lock', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: settings } = await supabase.from('tournament_settings').select('group_a_size, group_b_size').eq('id', 1).single();
    const [{ count: countA }, { count: countB }] = await Promise.all([
      supabase.from('teams').select('id', { count: 'exact', head: true }).eq('status', 'confirmed').eq('group_name', 'A'),
      supabase.from('teams').select('id', { count: 'exact', head: true }).eq('status', 'confirmed').eq('group_name', 'B'),
    ]);

    if ((countA ?? 0) !== (settings?.group_a_size ?? 17) || (countB ?? 0) !== (settings?.group_b_size ?? 17)) {
      return res.status(400).json({
        error: 'GROUPS_INCOMPLETE',
        message: `Both groups must have 17 confirmed teams before locking (Group A: ${countA ?? 0}, Group B: ${countB ?? 0}).`,
      });
    }

    const { error } = await supabase
      .from('tournament_settings')
      .update({ groups_locked: true, groups_locked_at: new Date().toISOString() })
      .eq('id', 1);
    if (error) throw error;

    return res.json({ message: 'Groups A & B are now locked.', groupsLocked: true });
  } catch (err) {
    console.error('[admin/groups/lock] error:', err.message);
    return res.status(500).json({ error: 'LOCK_FAILED', message: 'Failed to lock groups.' });
  }
});

/**
 * GET /api/admin/stage-slots?stage=GROUP_A|GROUP_B|LCQ|GRAND_FINALS
 * Returns alphabetical BGMI room slots (3–24, excluding 1, 2, 25) for any stage.
 */
router.get('/stage-slots', async (req, res) => {
  try {
    const stage = String(req.query.stage || 'GROUP_A').toUpperCase();
    if (!['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'].includes(stage)) {
      return res.status(400).json({ error: 'INVALID_STAGE', message: 'Invalid stage name.' });
    }

    const supabase = getSupabaseAdmin();
    const eligible = await getEligibleTeamsForStage(supabase, stage);
    if (eligible.length === 0) {
      return res.json({ stage, slots: [] });
    }

    const ids = eligible.map((t) => t.id);
    const { data: fullTeams, error } = await supabase
      .from('teams')
      .select('id, team_name, group_name, room_slot, captain_name, leader_phone, captain_email, current_stage, status')
      .in('id', ids);
    if (error) throw error;

    const slotted = assignAlphabeticalStageSlots(stage, fullTeams || [], {
      respectManualSlot: stage === 'GROUP_A' || stage === 'GROUP_B',
    });

    return res.json({ stage, slots: slotted });
  } catch (err) {
    console.error('[admin/stage-slots] error:', err.message);
    return res.status(500).json({ error: 'STAGE_SLOTS_FAILED', message: err.message });
  }
});

/**
 * GET /api/admin/export-captains?stage=GROUP_A|GROUP_B|LCQ|GRAND_FINALS OR ?group=A|B|ALL
 * Downloads CSV of room slots, team names, captain names, phones & emails (formula-injection safe).
 */
router.get('/export-captains', async (req, res) => {
  try {
    const stageParam = String(req.query.stage || '').toUpperCase();
    const supabase = getSupabaseAdmin();

    if (['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'].includes(stageParam)) {
      const eligible = await getEligibleTeamsForStage(supabase, stageParam);
      let fullTeams = [];
      if (eligible.length > 0) {
        const { data, error } = await supabase
          .from('teams')
          .select('id, group_name, room_slot, team_name, captain_name, leader_phone, captain_email, status, current_stage')
          .in('id', eligible.map((t) => t.id));
        if (error) throw error;
        fullTeams = data || [];
      }

      const stageLabelMap = {
        GROUP_A: 'Group A',
        GROUP_B: 'Group B',
        LCQ: 'LCQ',
        GRAND_FINALS: 'Grand Finals',
      };
      const slotted = assignAlphabeticalStageSlots(stageParam, fullTeams, {
        respectManualSlot: stageParam === 'GROUP_A' || stageParam === 'GROUP_B',
      });
      const csv = buildStageSlotCsv(stageLabelMap[stageParam], slotted);
      const slug = stageParam.toLowerCase().replace('_', '-');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="belgavi-battlegrounds-${slug}-slots.csv"`);
      return res.send(`\uFEFF${csv}`);
    }

    const group = String(req.query.group || 'ALL').toUpperCase();

    let query = supabase
      .from('teams')
      .select('group_name, room_slot, team_name, captain_name, leader_phone, captain_email, status, current_stage')
      .eq('status', 'confirmed')
      .order('group_name', { ascending: true })
      .order('room_slot', { ascending: true, nullsFirst: false })
      .order('team_name', { ascending: true });

    if (group === 'A' || group === 'B') {
      query = query.eq('group_name', group);
    }

    const { data, error } = await query;
    if (error) throw error;

    const csv = buildGroupCsv(data || []);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="belgavi-battlegrounds-group-${group.toLowerCase()}.csv"`);
    return res.send(`\uFEFF${csv}`);
  } catch (err) {
    console.error('[admin/export-captains] error:', err.message);
    return res.status(500).json({ error: 'EXPORT_FAILED', message: 'Could not export CSV.' });
  }
});

/**
 * GET /api/admin/scores/sheet?stage=GROUP_A&matchNumber=1
 * Returns the eligible teams, existing scores (if editing), and lock state for a match.
 */
router.get('/scores/sheet', async (req, res) => {
  try {
    const stage = String(req.query.stage || 'GROUP_A').toUpperCase();
    const matchNumber = Number(req.query.matchNumber || 1);
    if (!['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'].includes(stage) || ![1, 2, 3].includes(matchNumber)) {
      return res.status(400).json({ error: 'INVALID_MATCH', message: 'Invalid stage or match number.' });
    }

    const supabase = getSupabaseAdmin();
    const eligibleTeams = await getEligibleTeamsForStage(supabase, stage);

    const { data: match } = await supabase
      .from('matches')
      .select('*')
      .eq('stage', stage)
      .eq('match_number', matchNumber)
      .single();

    let existingScores = [];
    if (match) {
      const { data: scoreRows } = await supabase
        .from('match_scores')
        .select('team_id, wwcd, kills, position_points, penalty, penalty_notes, total_points')
        .eq('match_id', match.id);
      existingScores = scoreRows || [];
    }

    return res.json({
      stage,
      matchNumber,
      match,
      eligibleTeams,
      existingScores,
    });
  } catch (err) {
    console.error('[admin/scores/sheet] error:', err.message);
    return res.status(500).json({ error: 'SHEET_LOAD_FAILED', message: 'Could not load score entry sheet.' });
  }
});

/**
 * PUT /api/admin/scores
 * Saves or edits a match's complete score entries, recalculates standings & locks prior stages.
 */
router.put('/scores', async (req, res) => {
  try {
    const parsed = saveMatchScoresSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Invalid score payload.',
      });
    }

    const supabase = getSupabaseAdmin();
    const standings = await saveMatchScores({
      supabase,
      adminUserId: req.user.id,
      ...parsed.data,
    });

    return res.json({
      message: `${parsed.data.stage} Match ${parsed.data.matchNumber} saved and standings recalculated.`,
      standings,
    });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message || 'SCORES_SAVE_FAILED',
      message: err.userMessage || 'Could not save match scores.',
    });
  }
});

/**
 * GET /api/admin/email-logs
 */
router.get('/email-logs', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('email_logs')
      .select('id, team_id, recipient_email, event_type, provider, provider_message_id, status, attempts, error_message, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) throw error;
    return res.json({ logs: data || [] });
  } catch (err) {
    console.error('[admin/email-logs] error:', err.message);
    return res.status(500).json({ error: 'EMAIL_LOGS_FAILED', message: 'Could not load email logs.' });
  }
});

/**
 * POST /api/admin/email-logs/:id/retry
 */
router.post('/email-logs/:id/retry', async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const updated = await retryEmailLog({ supabase, logId: req.params.id });
    return res.json({ log: updated });
  } catch (err) {
    if (err.message === 'EMAIL_LOG_NOT_FOUND') {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Email log not found.' });
    }
    console.error('[admin/email-logs/retry] error:', err.message);
    return res.status(500).json({ error: 'RETRY_FAILED', message: 'Could not retry email.' });
  }
});

export default router;
