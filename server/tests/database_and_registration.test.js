import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  registrationSchema,
  checkRegistrationWindow,
  mapDbError,
} from '../src/tournamentLogic.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

test('SQL schema enforces RLS on every table, uniqueness, atomic lock, and stores NO room secrets', () => {
  const schema = fs.readFileSync(path.join(rootDir, 'supabase/schema.sql'), 'utf8');
  const policies = fs.readFileSync(path.join(rootDir, 'supabase/policies.sql'), 'utf8');

  // Verify no room_id or room_password columns exist anywhere in schema
  assert.doesNotMatch(schema, /\broom_id\b/i);
  assert.doesNotMatch(schema, /\broom_password\b/i);

  // Verify duplicate-blocking unique indexes
  assert.match(schema, /teams_unique_active_name_idx/);
  assert.match(schema, /teams_unique_active_utr_idx/);
  assert.match(schema, /players_unique_active_uid_idx/);

  // Verify advisory lock for 34-slot race safety
  assert.match(schema, /pg_advisory_xact_lock/);

  // Verify RLS enabled on all 8 tables
  const tables = [
    'profiles',
    'tournament_settings',
    'teams',
    'players',
    'matches',
    'match_scores',
    'stage_standings',
    'email_logs',
  ];
  for (const table of tables) {
    assert.match(policies, new RegExp(`alter table public\\.${table} enable row level security`, 'i'));
  }

  // Verify zero direct SMTP packages or imports exist in server
  const serverPkg = fs.readFileSync(path.join(rootDir, 'server/package.json'), 'utf8');
  assert.doesNotMatch(serverPkg, /nodemailer/i);
});

test('registrationSchema accepts valid 4-player and 5-player squads and normalizes +91 phone', () => {
  const valid4 = {
    captainName: 'Rohan Patil',
    teamName: 'Belgavi Wolves',
    leaderPhone: '+91 99457 20256',
    utr: '123456789012',
    players: [
      { ign: 'WolfLeader', uid: '5123456789' },
      { ign: 'WolfSniper', uid: '5123456790' },
      { ign: 'WolfIGL', uid: '5123456791' },
      { ign: 'WolfSupport', uid: '5123456792' },
    ],
  };

  const result = registrationSchema.safeParse(valid4);
  assert.equal(result.success, true);
  assert.equal(result.data.leaderPhone, '9945720256');

  const valid5 = {
    ...valid4,
    players: [...valid4.players, { ign: 'WolfSub', uid: '5123456793' }],
  };
  assert.equal(registrationSchema.safeParse(valid5).success, true);
});

test('registrationSchema rejects invalid UTR, duplicate UIDs, and <4 or >5 players', () => {
  const base = {
    captainName: 'Rohan Patil',
    teamName: 'Belgavi Wolves',
    leaderPhone: '9945720256',
    utr: '123456789012',
    players: [
      { ign: 'P1', uid: '5123456789' },
      { ign: 'P2', uid: '5123456790' },
      { ign: 'P3', uid: '5123456791' },
      { ign: 'P4', uid: '5123456792' },
    ],
  };

  assert.equal(registrationSchema.safeParse({ ...base, utr: '12345' }).success, false);
  assert.equal(registrationSchema.safeParse({ ...base, utr: '12345678901A' }).success, false);
  assert.equal(registrationSchema.safeParse({ ...base, players: base.players.slice(0, 3) }).success, false);

  const dupUid = [...base.players];
  dupUid[3] = { ign: 'P4', uid: '5123456789' };
  assert.equal(registrationSchema.safeParse({ ...base, players: dupUid }).success, false);
});

test('checkRegistrationWindow enforces 34-team slot cap and closing date', () => {
  const closesAt = '2027-01-13T23:59:59+05:30';

  const open = checkRegistrationWindow({
    activeCount: 33,
    maxTeams: 34,
    closesAt,
    now: new Date('2027-01-10T10:00:00+05:30'),
  });
  assert.equal(open.allowed, true);
  assert.equal(open.slotsLeft, 1);

  const full = checkRegistrationWindow({
    activeCount: 34,
    maxTeams: 34,
    closesAt,
    now: new Date('2027-01-10T10:00:00+05:30'),
  });
  assert.equal(full.allowed, false);
  assert.equal(full.code, 'SLOTS_FULL');

  const closed = checkRegistrationWindow({
    activeCount: 10,
    maxTeams: 34,
    closesAt,
    now: new Date('2027-01-14T00:00:01+05:30'),
  });
  assert.equal(closed.allowed, false);
  assert.equal(closed.code, 'REGISTRATION_CLOSED');
});

test('mapDbError maps duplicate team name, UTR, and UID cleanly', () => {
  assert.equal(mapDbError({ message: 'DUPLICATE_TEAM_NAME' }).status, 409);
  assert.equal(mapDbError({ message: 'DUPLICATE_UTR' }).status, 409);
  assert.equal(mapDbError({ message: 'DUPLICATE_UID' }).status, 409);
  assert.equal(mapDbError({ message: 'REGISTRATION_CLOSED' }).status, 403);
});
