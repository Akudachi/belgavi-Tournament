import test from 'node:test';
import assert from 'node:assert/strict';
import { assignGroupsRandomly, buildGroupCsv, csvEscape } from '../src/tournamentLogic.js';
import { sendAndLogTournamentEmail, retryEmailLog } from '../src/emailService.js';

function createMockEmailDb() {
  const rows = [];
  let seq = 1;
  return {
    rows,
    from(table) {
      assert.equal(table, 'email_logs');
      return {
        insert(payload) {
          const row = { id: `log-${seq++}`, ...payload, created_at: new Date().toISOString() };
          rows.push(row);
          return {
            select() {
              return {
                single: async () => ({ data: row, error: null }),
              };
            },
          };
        },
        select() {
          return {
            eq(col, val) {
              return {
                single: async () => {
                  const found = rows.find((r) => r[col] === val);
                  return { data: found || null, error: found ? null : new Error('Not found') };
                },
              };
            },
          };
        },
        update(patch) {
          return {
            eq(col, val) {
              return {
                select() {
                  return {
                    single: async () => {
                      const idx = rows.findIndex((r) => r[col] === val);
                      rows[idx] = { ...rows[idx], ...patch };
                      return { data: rows[idx], error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

test('assignGroupsRandomly splits 34 teams into disjoint Group A (17) and Group B (17)', () => {
  const ids = Array.from({ length: 34 }, (_, i) => `team-${i + 1}`);
  const { groupA, groupB } = assignGroupsRandomly(ids, 17);

  assert.equal(groupA.length, 17);
  assert.equal(groupB.length, 17);
  const combined = new Set([...groupA, ...groupB]);
  assert.equal(combined.size, 34);
  assert.throws(() => assignGroupsRandomly(ids.slice(0, 30), 17));
});

test('buildGroupCsv exports captains and prevents formula injection', () => {
  assert.equal(csvEscape('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  const csv = buildGroupCsv([
    {
      group_name: 'A',
      team_name: '=HackedTeam',
      captain_name: 'Rohan, Jr.',
      leader_phone: '9945720256',
      captain_email: 'rohan@gmail.com',
      status: 'confirmed',
      current_stage: 'group_stage',
    },
  ]);
  assert.match(csv, /'=HackedTeam/);
  assert.match(csv, /"Rohan, Jr\."/);
  assert.match(csv, /9945720256/);
});

test('sendAndLogTournamentEmail uses Brevo HTTPS API and logs success', async () => {
  const db = createMockEmailDb();
  let capturedUrl = '';
  const mockFetch = async (url, opts) => {
    capturedUrl = url;
    assert.equal(opts.method, 'POST');
    assert.equal(opts.headers['api-key'], 'test-brevo-key');
    return {
      ok: true,
      json: async () => ({ messageId: 'brevo-msg-1' }),
    };
  };

  const log = await sendAndLogTournamentEmail({
    supabase: db,
    teamId: 'team-1',
    recipientEmail: 'captain@gmail.com',
    eventType: 'registration_received',
    payload: { teamName: 'Belgavi Wolves', captainName: 'Rohan' },
    config: {
      provider: 'brevo',
      apiKey: 'test-brevo-key',
      fromName: 'Team Farretic Esports',
      fromAddress: 'noreply@farretic.in',
      frontendUrl: 'https://belgavi.vercel.app',
    },
    fetchImpl: mockFetch,
  });

  assert.equal(capturedUrl, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(log.status, 'sent');
  assert.equal(log.provider_message_id, 'brevo-msg-1');
  assert.equal(log.attempts, 1);
});

test('sendAndLogTournamentEmail logs failure on error and retryEmailLog succeeds via Resend HTTPS API', async () => {
  const db = createMockEmailDb();
  const failingFetch = async () => ({
    ok: false,
    status: 503,
    json: async () => ({ message: 'Provider temporarily unavailable' }),
  });

  const failedLog = await sendAndLogTournamentEmail({
    supabase: db,
    teamId: 'team-2',
    recipientEmail: 'captain2@gmail.com',
    eventType: 'team_rejected',
    payload: { teamName: 'Fort Raiders', captainName: 'Amit', reason: 'UTR mismatch' },
    config: {
      provider: 'resend',
      apiKey: 'test-resend-key',
      fromName: 'Team Farretic Esports',
      fromAddress: 'noreply@farretic.in',
      frontendUrl: 'https://belgavi.vercel.app',
    },
    fetchImpl: failingFetch,
  });

  assert.equal(failedLog.status, 'failed');
  assert.match(failedLog.error_message, /temporarily unavailable/);
  assert.equal(failedLog.attempts, 1);

  const okFetch = async (url, opts) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(opts.headers.Authorization, 'Bearer test-resend-key');
    return {
      ok: true,
      json: async () => ({ id: 'resend-msg-99' }),
    };
  };

  const retried = await retryEmailLog({
    supabase: db,
    logId: failedLog.id,
    config: {
      provider: 'resend',
      apiKey: 'test-resend-key',
      fromName: 'Team Farretic Esports',
      fromAddress: 'noreply@farretic.in',
      frontendUrl: 'https://belgavi.vercel.app',
    },
    fetchImpl: okFetch,
  });

  assert.equal(retried.status, 'sent');
  assert.equal(retried.attempts, 2);
  assert.equal(retried.provider_message_id, 'resend-msg-99');
  assert.equal(retried.error_message, null);
});
