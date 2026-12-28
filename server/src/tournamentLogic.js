import crypto from 'node:crypto';
import { z } from 'zod';

export const TOURNAMENT_CONSTANTS = {
  NAME: 'Belgavi Battlegrounds',
  ORGANISER: 'Team Farretic Esports',
  MAX_TEAMS: 34,
  GROUP_SIZE: 17,
  DIRECT_FINALS_PER_GROUP: 6,
  LCQ_QUALIFIERS: 4,
  FINALS_TEAMS: 16,
  MATCHES_PER_STAGE: 3,
  ENTRY_FEE_INR: 300,
  PRIZE_POOL_INR: 6000,
  WHATSAPP_URL: 'https://chat.whatsapp.com/LyGY7T0kE1nAJ0Q5ZnyLwl',
  INSTAGRAM_URL: 'https://www.instagram.com/team_farretic_esports',
  CONTACTS: ['99457 20256', '72047 85420', '78296 06988'],
};

export const STAGES = ['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'];

// BGMI custom room has 25 slots; slots 1, 2, and 25 are excluded (reserved/overflow).
// Available pool: 3..24 (22 playable slots — fits 17/group & 22 LCQ teams cleanly).
export const EXCLUDED_ROOM_SLOTS = [1, 2, 25];
export const AVAILABLE_ROOM_SLOTS = Array.from({ length: 22 }, (_, i) => i + 3); // [3..24]

/**
 * Assigns unique BGMI room slots (3–24, excluding 1, 2, 25) to a list of team IDs.
 * - mode: 'sequential_random' -> shuffles teams randomly, fills consecutive slots 3..3+N-1 (cleanest in BGMI lobby)
 * - mode: 'random_spread'     -> shuffles slots across all 3..24 randomly
 * - mode: 'alphabetical'      -> keeps incoming order (e.g. alphabetical) into 3..3+N-1
 */
export function assignRoomSlots(teamIds, mode = 'sequential_random') {
  if (!Array.isArray(teamIds)) {
    throw new Error('teamIds must be an array');
  }
  if (teamIds.length > AVAILABLE_ROOM_SLOTS.length) {
    throw new Error(`Maximum ${AVAILABLE_ROOM_SLOTS.length} playable slots (3–24) available, got ${teamIds.length} teams`);
  }

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = crypto.randomInt(0, i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  if (mode === 'alphabetical') {
    return teamIds.map((teamId, idx) => ({ teamId, roomSlot: AVAILABLE_ROOM_SLOTS[idx] }));
  }

  if (mode === 'random_spread') {
    const slotPool = shuffle(AVAILABLE_ROOM_SLOTS);
    return teamIds.map((teamId, idx) => ({ teamId, roomSlot: slotPool[idx] }));
  }

  // Default: sequential_random (random teams placed cleanly in consecutive slots 3, 4, 5...)
  const shuffledTeams = shuffle(teamIds);
  return shuffledTeams.map((teamId, idx) => ({ teamId, roomSlot: AVAILABLE_ROOM_SLOTS[idx] }));
}

/**
 * Assigns alphabetical BGMI room slots (3–24, excluding 1, 2, 25) for any stage's teams.
 * For GROUP_A / GROUP_B, if an admin already set manual room_slot values on teams,
 * those overrides are respected first while remaining teams get the next free slots alphabetically.
 */
export function assignAlphabeticalStageSlots(stage, teams, { respectManualSlot = false } = {}) {
  const sorted = [...(teams || [])].sort((a, b) =>
    String(a.team_name || '').localeCompare(String(b.team_name || ''), 'en', { sensitivity: 'base' }),
  );

  if (sorted.length > AVAILABLE_ROOM_SLOTS.length) {
    throw new Error(`Stage ${stage} has ${sorted.length} teams, exceeding ${AVAILABLE_ROOM_SLOTS.length} available slots (3–24).`);
  }

  if (!respectManualSlot) {
    return sorted.map((team, idx) => ({
      ...team,
      stage,
      room_slot: AVAILABLE_ROOM_SLOTS[idx],
    }));
  }

  const used = new Set();
  for (const t of sorted) {
    if (Number.isInteger(t.room_slot) && t.room_slot >= 3 && t.room_slot <= 24 && !used.has(t.room_slot)) {
      used.add(t.room_slot);
    }
  }
  const freePool = AVAILABLE_ROOM_SLOTS.filter((s) => !used.has(s));
  let cursor = 0;

  return sorted
    .map((team) => {
      if (Number.isInteger(team.room_slot) && team.room_slot >= 3 && team.room_slot <= 24) {
        return { ...team, stage, room_slot: team.room_slot };
      }
      const nextSlot = freePool[cursor++];
      return { ...team, stage, room_slot: nextSlot };
    })
    .sort((a, b) => (a.room_slot ?? 99) - (b.room_slot ?? 99));
}

export function buildStageSlotCsv(stageLabel, rows) {
  const headers = ['Stage', 'Room Slot', 'Team Name', 'Captain Name', 'Captain Phone', 'Captain Email', 'Group', 'Current Stage'];
  const csvRows = (rows || []).map((t) => [
    stageLabel,
    t.room_slot ?? 'TBD',
    t.team_name,
    t.captain_name ?? '',
    t.leader_phone ?? '',
    t.captain_email ?? '',
    t.group_name ?? 'Unassigned',
    t.current_stage ?? '',
  ]);
  return [headers, ...csvRows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

// Official Rule Book Scoring: 1 kill = 1 pt; 1st–7th = 10, 6, 5, 4, 3, 2, 1; 8th+ = 0
export const PLACEMENT_POINTS = {
  1: 10,
  2: 6,
  3: 5,
  4: 4,
  5: 3,
  6: 2,
  7: 1,
};

export function getPlacementPoints(placement) {
  const rank = Number(placement);
  if (!Number.isInteger(rank) || rank < 1) return 0;
  return PLACEMENT_POINTS[rank] ?? 0;
}

export const PENALTY_PRESETS = [
  { id: 'self_aid_desert', label: 'Self-aid kit (desert camo)', points: 10 },
  { id: 'self_aid_green', label: 'Self-aid kit (green camo)', points: 20 },
  { id: 'mortar', label: 'Mortar', points: 15 },
  { id: 'rocket_launcher', label: 'Rocket launcher', points: 15 },
  { id: 'other_illegal', label: 'Other prohibited gun/feature/advantage', points: 5 },
];

export const playerSchema = z.object({
  ign: z
    .string()
    .trim()
    .min(2, 'IGN must be at least 2 characters')
    .max(32, 'IGN must be 32 characters or fewer'),
  uid: z
    .string()
    .trim()
    .regex(/^[0-9]{6,16}$/, 'BGMI UID must be 6 to 16 digits'),
});

export const registrationSchema = z
  .object({
    captainName: z
      .string()
      .trim()
      .min(2, 'Captain name is required')
      .max(60, 'Captain name is too long'),
    teamName: z
      .string()
      .trim()
      .min(2, 'Team name must be at least 2 characters')
      .max(40, 'Team name must be 40 characters or fewer'),
    leaderPhone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, ''))
      .refine((v) => /^[6-9][0-9]{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number'),
    utr: z
      .string()
      .trim()
      .regex(/^[0-9]{12}$/, 'UTR must be exactly 12 digits'),
    players: z
      .array(playerSchema)
      .min(4, '4 main players are required')
      .max(5, 'Maximum 5 players (4 main + 1 optional substitute)'),
  })
  .superRefine((data, ctx) => {
    const seen = new Set();
    data.players.forEach((p, idx) => {
      if (seen.has(p.uid)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['players', idx, 'uid'],
          message: `Duplicate UID ${p.uid} inside the same team`,
        });
      }
      seen.add(p.uid);
    });
  });

export const scoreEntrySchema = z.object({
  teamId: z.string().uuid('Invalid team ID'),
  wwcd: z.boolean().default(false),
  kills: z.number().int().min(0).max(100),
  positionPoints: z.number().int().min(0).max(10),
  penalty: z.number().int().min(0).max(200).default(0),
  penaltyNotes: z.string().trim().max(240).optional().nullable(),
});

export const saveMatchScoresSchema = z.object({
  stage: z.enum(['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS']),
  matchNumber: z.number().int().min(1).max(3),
  mapName: z.string().trim().max(40).optional().nullable(),
  scheduledTime: z.string().trim().max(60).optional().nullable(),
  entries: z.array(scoreEntrySchema).min(1),
});

/**
 * Server-side registration window check (cap + closing deadline).
 */
export function checkRegistrationWindow({ activeCount, maxTeams, closesAt, now = new Date() }) {
  const closeDate = new Date(closesAt);
  if (Number.isNaN(closeDate.getTime())) {
    return { allowed: false, code: 'INVALID_DEADLINE', message: 'Tournament deadline is not configured.' };
  }
  if (now.getTime() > closeDate.getTime()) {
    return {
      allowed: false,
      code: 'REGISTRATION_CLOSED',
      message: 'Registration closed on 13 Jan 2027, 11:59 PM IST.',
    };
  }
  if (activeCount >= maxTeams) {
    return {
      allowed: false,
      code: 'SLOTS_FULL',
      message: `All ${maxTeams} team slots are currently held by pending or confirmed teams.`,
    };
  }
  return { allowed: true, slotsLeft: Math.max(0, maxTeams - activeCount) };
}

/**
 * Cryptographically strong Fisher-Yates shuffle splitting teams into Group A and B.
 */
export function assignGroupsRandomly(teamIds, groupSize = 17) {
  if (!Array.isArray(teamIds)) {
    throw new Error('teamIds must be an array');
  }
  if (teamIds.length !== groupSize * 2) {
    throw new Error(`Expected exactly ${groupSize * 2} confirmed teams to auto-assign, got ${teamIds.length}`);
  }
  const shuffled = [...teamIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return {
    groupA: shuffled.slice(0, groupSize),
    groupB: shuffled.slice(groupSize),
  };
}

/**
 * Ensures a match saves ONLY when every eligible team has exactly one entry.
 */
export function validateMatchEntriesComplete(eligibleTeamIds, entries) {
  const eligibleSet = new Set(eligibleTeamIds);
  const seen = new Set();
  const missing = [];
  const unexpected = [];

  for (const entry of entries) {
    if (!eligibleSet.has(entry.teamId)) {
      unexpected.push(entry.teamId);
    }
    if (seen.has(entry.teamId)) {
      return { valid: false, message: 'Duplicate team entry found in match scores.', missing: [], unexpected };
    }
    seen.add(entry.teamId);
  }

  for (const teamId of eligibleTeamIds) {
    if (!seen.has(teamId)) {
      missing.push(teamId);
    }
  }

  if (unexpected.length > 0) {
    return {
      valid: false,
      message: 'One or more submitted teams do not belong to this stage.',
      missing,
      unexpected,
    };
  }

  if (missing.length > 0) {
    return {
      valid: false,
      message: `All ${eligibleTeamIds.length} teams must have an entry before saving (${missing.length} missing).`,
      missing,
      unexpected,
    };
  }

  return { valid: true, missing: [], unexpected: [] };
}

/**
 * Checks whether a stage must be locked because the next stage already has saved scores.
 */
export function isStageLockedByNextStage(stage, matches) {
  const hasSaved = (targetStage) =>
    matches.some((m) => m.stage === targetStage && m.is_saved === true);

  if (stage === 'GROUP_A' || stage === 'GROUP_B') {
    return hasSaved('LCQ') || hasSaved('GRAND_FINALS');
  }
  if (stage === 'LCQ') {
    return hasSaved('GRAND_FINALS');
  }
  return false;
}

/**
 * Computes full standings, tie-breakers, provisional flag & qualification status.
 * Tie-break order: total_points DESC -> wwcd DESC -> position_points DESC -> kills DESC -> team_name ASC
 */
export function computeStageStandings(stage, eligibleTeams, savedScores, savedMatchCount) {
  const isProvisional = savedMatchCount < TOURNAMENT_CONSTANTS.MATCHES_PER_STAGE;
  const totals = new Map();

  for (const team of eligibleTeams) {
    totals.set(team.id, {
      stage,
      team_id: team.id,
      team_name: team.team_name,
      matches_played: 0,
      wwcd: 0,
      kills: 0,
      position_points: 0,
      penalty: 0,
      total_points: 0,
      rank: 0,
      qualification_status: 'active',
      is_provisional: isProvisional,
    });
  }

  for (const row of savedScores) {
    const agg = totals.get(row.team_id);
    if (!agg) continue;
    const kills = Number(row.kills) || 0;
    const pos = Number(row.position_points) || 0;
    const penalty = Number(row.penalty) || 0;
    agg.matches_played += 1;
    agg.wwcd += row.wwcd ? 1 : 0;
    agg.kills += kills;
    agg.position_points += pos;
    agg.penalty += penalty;
    agg.total_points += kills + pos - penalty; // Official formula: kills + position points - penalty
  }

  const sorted = [...totals.values()].sort((a, b) => {
    if (b.total_points !== a.total_points) return b.total_points - a.total_points;
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd;
    if (b.position_points !== a.position_points) return b.position_points - a.position_points;
    if (b.kills !== a.kills) return b.kills - a.kills;
    return a.team_name.localeCompare(b.team_name);
  });

  return sorted.map((row, idx) => {
    const rank = idx + 1;
    let qualification_status = 'active';
    if (savedMatchCount >= 1) {
      if (stage === 'GROUP_A' || stage === 'GROUP_B') {
        qualification_status = rank <= TOURNAMENT_CONSTANTS.DIRECT_FINALS_PER_GROUP ? 'direct_finals' : 'lcq';
      } else if (stage === 'LCQ') {
        qualification_status = rank <= TOURNAMENT_CONSTANTS.LCQ_QUALIFIERS ? 'finals_from_lcq' : 'eliminated';
      } else if (stage === 'GRAND_FINALS') {
        if (rank === 1) qualification_status = 'champion';
        else if (rank === 2) qualification_status = 'runner_up';
        else if (rank === 3) qualification_status = 'third_place';
      }
    }
    return { ...row, rank, qualification_status };
  });
}

/**
 * Neutralize spreadsheet formula injection and properly quote CSV fields.
 */
export function csvEscape(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildGroupCsv(teams) {
  const headers = ['Group', 'Room Slot', 'Team Name', 'Captain Name', 'Captain Phone', 'Captain Email', 'Status', 'Current Stage'];
  const rows = teams.map((t) => [
    t.group_name ?? 'Unassigned',
    t.room_slot ?? 'TBD',
    t.team_name,
    t.captain_name,
    t.leader_phone,
    t.captain_email,
    t.status,
    t.current_stage,
  ]);
  return [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
}

export function mapDbError(error) {
  const msg = error?.message || '';
  if (msg.includes('REGISTRATION_CLOSED')) {
    return { status: 403, code: 'REGISTRATION_CLOSED', message: 'Registration closed on 13 Jan 2027, 11:59 PM IST.' };
  }
  if (msg.includes('SLOTS_FULL')) {
    return { status: 409, code: 'SLOTS_FULL', message: 'All 34 team slots are full.' };
  }
  if (msg.includes('CAPTAIN_ALREADY_REGISTERED')) {
    return { status: 409, code: 'CAPTAIN_ALREADY_REGISTERED', message: 'This Google account already has an active team registration.' };
  }
  if (msg.includes('DUPLICATE_TEAM_NAME') || msg.includes('teams_unique_active_name_idx')) {
    return { status: 409, code: 'DUPLICATE_TEAM_NAME', message: 'That team name is already registered. Choose a different team name.' };
  }
  if (msg.includes('DUPLICATE_UTR') || msg.includes('teams_unique_active_utr_idx')) {
    return { status: 409, code: 'DUPLICATE_UTR', message: 'That 12-digit UTR has already been used.' };
  }
  if (msg.includes('DUPLICATE_UID') || msg.includes('players_unique_active_uid_idx')) {
    return { status: 409, code: 'DUPLICATE_UID', message: 'One of the player BGMI UIDs is already registered with another team.' };
  }
  if (msg.includes('DUPLICATE_UID_IN_TEAM')) {
    return { status: 400, code: 'DUPLICATE_UID_IN_TEAM', message: 'All players in your team must have distinct BGMI UIDs.' };
  }
  if (msg.includes('INVALID_PLAYER_COUNT')) {
    return { status: 400, code: 'INVALID_PLAYER_COUNT', message: 'Provide 4 main players and optionally 1 substitute (4–5 players total).' };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong while processing your request.' };
}
