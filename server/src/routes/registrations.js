import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { getSupabaseAdmin } from '../supabase.js';
import {
  registrationSchema,
  checkRegistrationWindow,
  assignAlphabeticalStageSlots,
  mapDbError,
} from '../tournamentLogic.js';
import { sendAndLogTournamentEmail } from '../emailService.js';
import { getEligibleTeamsForStage } from '../standingsService.js';

const router = Router();

/**
 * POST /api/registrations
 * Creates (or resubmits if previously rejected) a team registration atomically.
 * Enforces 1 login per team, 34-slot limit, closing deadline, and duplicate checks.
 */
router.post('/registrations', requireAuth, async (req, res) => {
  try {
    const parsed = registrationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message || 'Please check your registration details.',
        issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }

    const supabase = getSupabaseAdmin();

    // Pre-check window cleanly before atomic RPC (the RPC also re-checks inside advisory lock!)
    const [{ data: settings }, { count: activeCount }] = await Promise.all([
      supabase.from('tournament_settings').select('max_teams, registration_closes_at').eq('id', 1).single(),
      supabase.from('teams').select('id', { count: 'exact', head: true }).in('status', ['pending', 'confirmed']),
    ]);

    const windowCheck = checkRegistrationWindow({
      activeCount: activeCount ?? 0,
      maxTeams: settings?.max_teams ?? Number(process.env.MAX_TEAMS || 34),
      closesAt: settings?.registration_closes_at ?? process.env.REGISTRATION_CLOSES_AT,
    });

    if (!windowCheck.allowed) {
      return res.status(windowCheck.code === 'SLOTS_FULL' ? 409 : 403).json({
        error: windowCheck.code,
        message: windowCheck.message,
      });
    }

    const { captainName, teamName, leaderPhone, utr, players } = parsed.data;

    const { data: rpcResult, error: rpcErr } = await supabase.rpc('register_team_atomic', {
      p_captain_user_id: req.user.id,
      p_captain_name: captainName,
      p_captain_email: req.user.email,
      p_leader_phone: leaderPhone,
      p_team_name: teamName,
      p_utr: utr,
      p_players: players,
    });

    if (rpcErr) {
      const mapped = mapDbError(rpcErr);
      return res.status(mapped.status).json({ error: mapped.code, message: mapped.message });
    }

    // Send & log confirmation-received email via HTTPS API (never blocks registration on email error)
    const emailLog = await sendAndLogTournamentEmail({
      supabase,
      teamId: rpcResult.team_id,
      recipientEmail: req.user.email,
      eventType: 'registration_received',
      payload: {
        teamName,
        captainName,
        isResubmission: Boolean(rpcResult.is_resubmission),
      },
    });

    return res.status(rpcResult.is_resubmission ? 200 : 201).json({
      message: rpcResult.is_resubmission
        ? 'Team resubmitted! Status is Pending verification.'
        : 'Team registered! Status is Pending verification.',
      team: rpcResult,
      emailStatus: emailLog?.status || 'failed',
    });
  } catch (err) {
    console.error('[registrations] POST error:', err.message);
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Registration failed unexpectedly.' });
  }
});

/**
 * GET /api/my-team
 * Authenticated captain dashboard: own team details, group teammates (names only!),
 * current stage, match timing placeholders, and public standings.
 */
router.get('/my-team', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();

    const { data: team, error: teamErr } = await supabase
      .from('teams')
      .select('id, captain_name, captain_email, leader_phone, team_name, utr, status, rejection_reason, group_name, room_slot, current_stage, created_at, updated_at')
      .eq('captain_user_id', req.user.id)
      .maybeSingle();

    if (teamErr) throw teamErr;

    const { data: settings } = await supabase
      .from('tournament_settings')
      .select('match_timings, group_stage_date, lcq_date, finals_date, registration_closes_at, groups_locked')
      .eq('id', 1)
      .single();

    if (!team) {
      return res.json({
        registered: false,
        profile: req.user,
        settings,
      });
    }

    const [{ data: players }, { data: groupTeams }] = await Promise.all([
      supabase
        .from('players')
        .select('slot_number, is_substitute, ign, uid')
        .eq('team_id', team.id)
        .order('slot_number', { ascending: true }),
      team.group_name
        ? supabase
            .from('public_teams')
            .select('id, team_name, group_name, room_slot, current_stage')
            .eq('group_name', team.group_name)
            .order('room_slot', { ascending: true, nullsFirst: false })
            .order('team_name', { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

    // Compute alphabetical BGMI room slots (3–24, excluding 1, 2, 25) for every stage this team plays
    const stageSlots = [];
    const candidateStages = [];
    if (team.status === 'confirmed' && team.group_name === 'A') candidateStages.push('GROUP_A');
    if (team.status === 'confirmed' && team.group_name === 'B') candidateStages.push('GROUP_B');
    if (team.status === 'confirmed') candidateStages.push('LCQ', 'GRAND_FINALS');

    const groupTeamList = (groupTeams || []).map((gt) => ({
      ...gt,
      room_slot: gt.id === team.id ? team.room_slot : gt.room_slot,
    }));
    const slottedGroupTeams =
      team.group_name && groupTeamList.length > 0
        ? assignAlphabeticalStageSlots(team.group_name === 'B' ? 'GROUP_B' : 'GROUP_A', groupTeamList, {
            respectManualSlot: true,
          })
        : groupTeamList;

    for (const st of candidateStages) {
      if (st === 'GROUP_A' || st === 'GROUP_B') {
        const mine = slottedGroupTeams.find((x) => x.id === team.id);
        if (mine) {
          stageSlots.push({ stage: st, room_slot: mine.room_slot });
        }
      } else {
        const eligible = await getEligibleTeamsForStage(supabase, st);
        if (eligible.some((e) => e.id === team.id)) {
          const slotted = assignAlphabeticalStageSlots(st, eligible, { respectManualSlot: false });
          const mine = slotted.find((x) => x.id === team.id);
          if (mine) {
            stageSlots.push({ stage: st, room_slot: mine.room_slot });
          }
        }
      }
    }

    // Current stage slot takes priority (Finals > LCQ > Group)
    const activeStageKey =
      team.current_stage === 'grand_finals'
        ? 'GRAND_FINALS'
        : team.current_stage === 'lcq'
        ? 'LCQ'
        : team.group_name === 'B'
        ? 'GROUP_B'
        : team.group_name === 'A'
        ? 'GROUP_A'
        : null;

    const currentStageSlot =
      stageSlots.find((s) => s.stage === activeStageKey)?.room_slot ??
      stageSlots[stageSlots.length - 1]?.room_slot ??
      team.room_slot ??
      null;

    return res.json({
      registered: true,
      profile: req.user,
      team: {
        ...team,
        players: players || [],
      },
      groupTeams: slottedGroupTeams,
      stageSlots,
      currentStageSlot,
      currentStageKey: activeStageKey,
      settings,
    });
  } catch (err) {
    console.error('[my-team] GET error:', err.message);
    return res.status(500).json({ error: 'MY_TEAM_FAILED', message: 'Could not load your team dashboard.' });
  }
});

export default router;
