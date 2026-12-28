import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Shuffle,
  Lock,
  Download,
  RefreshCw,
  Mail,
  Trophy,
  Users,
  Loader2,
  AlertTriangle,
  Save,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { STAGE_LABELS, PLACEMENT_TABLE, PENALTY_ITEMS } from '../lib/constants';

const ADMIN_TABS = [
  { id: 'teams', label: 'Teams & Approvals', icon: Users },
  { id: 'groups', label: 'Groups A / B & Export', icon: Shuffle },
  { id: 'scores', label: 'Match Scores', icon: Trophy },
  { id: 'emails', label: 'Email Logs', icon: Mail },
];

export default function Admin() {
  const [tab, setTab] = useState('teams');
  const [overview, setOverview] = useState(null);
  const [teams, setTeams] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Teams filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState('');

  // Scores state
  const [scoreStage, setScoreStage] = useState('GROUP_A');
  const [scoreMatch, setScoreMatch] = useState(1);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetData, setSheetData] = useState(null);
  const [scoreRows, setScoreRows] = useState({});
  const [savingScores, setSavingScores] = useState(false);

  const flash = (msg) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4500);
  };

  const loadCore = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const [ov, teamRes, logsRes] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch(`/api/admin/teams?${params.toString()}`),
        apiFetch('/api/admin/email-logs'),
      ]);
      setOverview(ov);
      setTeams(teamRes.teams || []);
      setEmailLogs(logsRes.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  const loadScoreSheet = useCallback(async () => {
    setSheetLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/api/admin/scores/sheet?stage=${scoreStage}&matchNumber=${scoreMatch}`);
      setSheetData(res);
      const map = {};
      const existingByTeam = new Map((res.existingScores || []).map((s) => [s.team_id, s]));
      for (const t of res.eligibleTeams || []) {
        const ex = existingByTeam.get(t.id);
        map[t.id] = {
          wwcd: Boolean(ex?.wwcd),
          kills: ex ? String(ex.kills) : '',
          positionPoints: ex ? String(ex.position_points) : '',
          penalty: ex ? String(ex.penalty ?? 0) : '0',
          penaltyNotes: ex?.penalty_notes || '',
        };
      }
      setScoreRows(map);
    } catch (err) {
      setError(err.message || 'Failed to load score sheet.');
    } finally {
      setSheetLoading(false);
    }
  }, [scoreStage, scoreMatch]);

  useEffect(() => {
    if (tab === 'scores') {
      loadScoreSheet();
    }
  }, [tab, loadScoreSheet]);

  const handleConfirm = async (teamId) => {
    setBusyId(teamId);
    setError('');
    try {
      const res = await apiFetch(`/api/admin/teams/${teamId}/confirm`, { method: 'POST' });
      flash(`Confirmed team. Email status: ${res.emailLog?.status || 'logged'}`);
      await loadCore();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    setError('');
    try {
      const res = await apiFetch(`/api/admin/teams/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      setRejectTarget(null);
      setRejectReason('');
      flash(`Team rejected. Email status: ${res.emailLog?.status || 'logged'}`);
      await loadCore();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleManualGroup = async (teamId, groupName) => {
    setBusyId(teamId);
    setError('');
    try {
      await apiFetch('/api/admin/groups/assign-manual', {
        method: 'POST',
        body: JSON.stringify({ teamId, groupName: groupName || null }),
      });
      flash('Group assignment updated.');
      await loadCore();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleAutoAssign = async () => {
    if (!window.confirm('Randomly split all 34 confirmed teams into Group A (17) and Group B (17)?')) return;
    setError('');
    try {
      const res = await apiFetch('/api/admin/groups/auto-assign', { method: 'POST' });
      flash(res.message);
      await loadCore();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLockGroups = async () => {
    if (!window.confirm('Lock Groups A and B permanently? They cannot be edited after locking.')) return;
    setError('');
    try {
      const res = await apiFetch('/api/admin/groups/lock', { method: 'POST' });
      flash(res.message);
      await loadCore();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportCsv = async (group) => {
    try {
      const res = await apiFetch(`/api/admin/export-captains?group=${group}`, { rawResponse: true });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `belgavi-battlegrounds-group-${group.toLowerCase()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flash(`Downloaded Group ${group} captains CSV.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveScores = async () => {
    if (!sheetData?.eligibleTeams?.length) return;
    setError('');

    const entries = [];
    for (const t of sheetData.eligibleTeams) {
      const row = scoreRows[t.id];
      if (!row || row.kills === '' || row.positionPoints === '') {
        setError(`Enter both Kills and Position Points for "${t.team_name}" before saving.`);
        return;
      }
      entries.push({
        teamId: t.id,
        wwcd: Boolean(row.wwcd),
        kills: Number(row.kills),
        positionPoints: Number(row.positionPoints),
        penalty: Number(row.penalty) || 0,
        penaltyNotes: row.penaltyNotes || null,
      });
    }

    setSavingScores(true);
    try {
      const res = await apiFetch('/api/admin/scores', {
        method: 'PUT',
        body: JSON.stringify({
          stage: scoreStage,
          matchNumber: scoreMatch,
          entries,
        }),
      });
      flash(res.message);
      await loadScoreSheet();
      await loadCore();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingScores(false);
    }
  };

  const handleRetryEmail = async (logId) => {
    setBusyId(logId);
    setError('');
    try {
      const res = await apiFetch(`/api/admin/email-logs/${logId}/retry`, { method: 'POST' });
      flash(`Retry complete. Status: ${res.log?.status}`);
      await loadCore();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const counts = overview?.counts || {
    total: 0,
    pending: 0,
    confirmed: 0,
    rejected: 0,
    slotsLeft: 34,
    groupACount: 0,
    groupBCount: 0,
    failedEmails: 0,
  };
  const groupsLocked = Boolean(overview?.settings?.groups_locked);
  const confirmedTeams = teams.filter((t) => t.status === 'confirmed');

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
            Restricted Organiser Console
          </p>
          <h1 className="mt-1 font-serifTitle text-3xl sm:text-4xl font-bold text-gold-gradient uppercase">
            Admin Panel
          </h1>
        </div>
        <button type="button" onClick={loadCore} className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
        </button>
      </div>

      {/* KPI Counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total', value: counts.total, color: 'text-zinc-100' },
          { label: 'Pending', value: counts.pending, color: 'text-amber-300' },
          { label: 'Confirmed', value: counts.confirmed, color: 'text-emerald-300' },
          { label: 'Rejected', value: counts.rejected, color: 'text-red-300' },
          { label: 'Slots Left', value: counts.slotsLeft, color: 'text-gold-gradient' },
        ].map((kpi) => (
          <div key={kpi.label} className="card-gamer clip-angled-sm p-4">
            <p className="text-[10px] font-semibold tracking-[0.22em] text-zinc-400 uppercase">
              {kpi.label}
            </p>
            <p className={`mt-1 font-display text-3xl tabular-nums ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/45 bg-emerald-500/12 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/45 bg-red-500/12 px-4 py-3 text-sm text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {ADMIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`clip-angled-sm inline-flex items-center gap-2 px-4 py-2 font-condensed text-sm tracking-wider uppercase ${
              tab === t.id
                ? 'btn-gold'
                : 'border border-gold-500/35 bg-obsidian-900 text-zinc-300 hover:text-gold-200'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
            {t.id === 'emails' && counts.failedEmails > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
                {counts.failedEmails}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ================= TAB: TEAMS ================= */}
      {tab === 'teams' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search team, captain, phone, UTR, IGN, UID..."
                className="input-gamer pl-9 text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-gamer w-auto text-sm"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="space-y-3">
            {teams.map((team) => (
              <div key={team.id} className="card-gamer clip-angled-sm p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
                        {team.team_name}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          team.status === 'confirmed'
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                            : team.status === 'rejected'
                            ? 'border-red-400/50 bg-red-500/15 text-red-200'
                            : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                        }`}
                      >
                        {team.status}
                      </span>
                      {team.group_name && (
                        <span className="rounded bg-gold-500/20 px-2 py-0.5 text-[10px] font-bold text-gold-200 uppercase">
                          Group {team.group_name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-300">
                      Captain: <strong>{team.captain_name}</strong> • Phone:{' '}
                      <strong className="text-gold-200 tabular-nums">{team.leader_phone}</strong> • Email:{' '}
                      {team.captain_email}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      UTR: <code className="text-gold-200 tracking-wider">{team.utr}</code>
                      {team.rejection_reason && (
                        <span className="ml-3 text-red-300">Reason: {team.rejection_reason}</span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {team.status !== 'confirmed' && (
                      <button
                        type="button"
                        disabled={busyId === team.id}
                        onClick={() => handleConfirm(team.id)}
                        className="inline-flex items-center gap-1.5 rounded bg-emerald-600/90 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                      </button>
                    )}
                    {team.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={busyId === team.id}
                        onClick={() => {
                          setRejectTarget(team);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded bg-red-600/85 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    )}
                  </div>
                </div>

                {/* Players */}
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {(team.players || []).map((p) => (
                    <div key={p.id || p.slot_number} className="rounded border border-gold-500/15 bg-obsidian-950 px-3 py-2 text-xs">
                      <div className="font-semibold text-zinc-200 truncate">
                        {p.ign}{' '}
                        {p.is_substitute && <span className="text-[10px] text-gold-300">(Sub)</span>}
                      </div>
                      <div className="text-zinc-500 tabular-nums">{p.uid}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {teams.length === 0 && (
              <div className="card-gamer clip-angled-sm p-10 text-center text-sm text-zinc-400">
                No teams match the current filter.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB: GROUPS ================= */}
      {tab === 'groups' && (
        <div className="space-y-5">
          <div className="card-gamer clip-angled-sm p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-zinc-300">
              <strong className="text-gold-200">Group A:</strong> {counts.groupACount} / 17 &nbsp;|&nbsp;{' '}
              <strong className="text-gold-200">Group B:</strong> {counts.groupBCount} / 17 &nbsp;|&nbsp;{' '}
              {groupsLocked ? (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                  <Lock className="h-3.5 w-3.5" /> Locked
                </span>
              ) : (
                <span className="text-amber-300">Unlocked</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {!groupsLocked && (
                <>
                  <button type="button" onClick={handleAutoAssign} className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs">
                    <Shuffle className="h-3.5 w-3.5" /> Random Auto-Assign
                  </button>
                  <button type="button" onClick={handleLockGroups} className="btn-gold clip-angled-sm px-4 py-2 text-xs">
                    <Lock className="h-3.5 w-3.5" /> Lock Groups
                  </button>
                </>
              )}
              <button type="button" onClick={() => handleExportCsv('A')} className="btn-outline-gold clip-angled-sm px-3.5 py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> Export Group A
              </button>
              <button type="button" onClick={() => handleExportCsv('B')} className="btn-outline-gold clip-angled-sm px-3.5 py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> Export Group B
              </button>
              <button type="button" onClick={() => handleExportCsv('ALL')} className="btn-outline-gold clip-angled-sm px-3.5 py-2 text-xs">
                <Download className="h-3.5 w-3.5" /> Export All
              </button>
            </div>
          </div>

          <div className="card-gamer clip-angled-sm overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-gold-500/20 bg-obsidian-950 text-[11px] font-condensed tracking-widest text-gold-300 uppercase">
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Captain</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4 text-right">Group</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-500/10">
                {confirmedTeams.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-4 font-semibold text-zinc-100">{t.team_name}</td>
                    <td className="py-2.5 px-4 text-zinc-300">{t.captain_name}</td>
                    <td className="py-2.5 px-4 text-zinc-400 tabular-nums">{t.leader_phone}</td>
                    <td className="py-2.5 px-4 text-right">
                      <select
                        disabled={groupsLocked || busyId === t.id}
                        value={t.group_name || ''}
                        onChange={(e) => handleManualGroup(t.id, e.target.value)}
                        className="input-gamer w-32 py-1.5 text-xs inline-block"
                      >
                        <option value="">Unassigned</option>
                        <option value="A">Group A</option>
                        <option value="B">Group B</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB: SCORES ================= */}
      {tab === 'scores' && (
        <div className="space-y-4">
          <div className="card-gamer clip-angled-sm p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={scoreStage}
                onChange={(e) => setScoreStage(e.target.value)}
                className="input-gamer w-auto text-sm"
              >
                {Object.entries(STAGE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={scoreMatch}
                onChange={(e) => setScoreMatch(Number(e.target.value))}
                className="input-gamer w-auto text-sm"
              >
                <option value={1}>Match 1</option>
                <option value={2}>Match 2</option>
                <option value={3}>Match 3</option>
              </select>
              {sheetData?.match?.is_locked && (
                <span className="inline-flex items-center gap-1 rounded border border-zinc-600 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                  <Lock className="h-3.5 w-3.5" /> Locked (Next stage has scores)
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={savingScores || sheetData?.match?.is_locked || !sheetData?.eligibleTeams?.length}
              onClick={handleSaveScores}
              className="btn-gold clip-angled-sm px-5 py-2.5 text-xs"
            >
              {savingScores ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Match Scores
            </button>
          </div>

          {sheetLoading ? (
            <div className="card-gamer flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
            </div>
          ) : !sheetData?.eligibleTeams?.length ? (
            <div className="card-gamer clip-angled-sm p-8 text-center text-sm text-zinc-400">
              No eligible teams found for {STAGE_LABELS[scoreStage]} yet. Complete previous stage assignment/scores first.
            </div>
          ) : (
            <div className="card-gamer clip-angled-sm overflow-x-auto">
              <div className="border-b border-gold-500/20 bg-obsidian-950/90 px-4 py-2.5 text-[11px] text-zinc-400">
                <strong className="text-gold-200">Official Scoring:</strong> 1 kill = 1 pt | 1st–7th = 10, 6, 5, 4, 3, 2, 1; 8th+ = 0 |{' '}
                <strong className="text-red-300">Total = Kills + Position Points − Penalty</strong>
              </div>
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gold-500/20 bg-obsidian-950 text-[11px] font-condensed tracking-widest text-gold-300 uppercase">
                    <th className="py-3 px-3">#</th>
                    <th className="py-3 px-3">Team</th>
                    <th className="py-3 px-2 text-center">WWCD</th>
                    <th className="py-3 px-2 text-center">Kills</th>
                    <th className="py-3 px-2 text-center">Pos Pts</th>
                    <th className="py-3 px-2 text-center text-red-300">Penalty</th>
                    <th className="py-3 px-2">Preset</th>
                    <th className="py-3 px-3 text-center">Auto Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold-500/10">
                  {sheetData.eligibleTeams.map((t, idx) => {
                    const row = scoreRows[t.id] || {
                      wwcd: false,
                      kills: '',
                      positionPoints: '',
                      penalty: '0',
                      penaltyNotes: '',
                    };
                    const total =
                      (Number(row.kills) || 0) +
                      (Number(row.positionPoints) || 0) -
                      (Number(row.penalty) || 0);
                    const disabled = Boolean(sheetData.match?.is_locked);
                    return (
                      <tr key={t.id}>
                        <td className="py-2.5 px-3 text-xs text-zinc-500 tabular-nums">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-zinc-100">{t.team_name}</td>
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={Boolean(row.wwcd)}
                            onChange={(e) =>
                              setScoreRows((prev) => ({
                                ...prev,
                                [t.id]: {
                                  ...prev[t.id],
                                  wwcd: e.target.checked,
                                  positionPoints: e.target.checked ? '10' : prev[t.id]?.positionPoints,
                                },
                              }))
                            }
                            className="h-4 w-4 accent-amber-400"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            disabled={disabled}
                            value={row.kills}
                            onChange={(e) =>
                              setScoreRows((prev) => ({
                                ...prev,
                                [t.id]: { ...prev[t.id], kills: e.target.value },
                              }))
                            }
                            className="input-gamer w-16 py-1 text-center text-sm tabular-nums inline-block"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <select
                            disabled={disabled}
                            value={row.positionPoints}
                            onChange={(e) =>
                              setScoreRows((prev) => ({
                                ...prev,
                                [t.id]: {
                                  ...prev[t.id],
                                  positionPoints: e.target.value,
                                  wwcd: e.target.value === '10',
                                },
                              }))
                            }
                            className="input-gamer w-24 py-1 text-center text-xs tabular-nums inline-block"
                          >
                            <option value="">Select</option>
                            {PLACEMENT_TABLE.map((p) => (
                              <option key={p.placement} value={String(p.points)}>
                                {p.placement} ({p.points})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            max="200"
                            disabled={disabled}
                            value={row.penalty}
                            onChange={(e) =>
                              setScoreRows((prev) => ({
                                ...prev,
                                [t.id]: { ...prev[t.id], penalty: e.target.value },
                              }))
                            }
                            className="input-gamer w-16 py-1 text-center text-sm text-red-300 border-red-500/35 tabular-nums inline-block"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            disabled={disabled}
                            value=""
                            onChange={(e) => {
                              const picked = PENALTY_ITEMS.find((x) => x.id === e.target.value);
                              if (!picked) return;
                              setScoreRows((prev) => {
                                const current = prev[t.id] || { penalty: '0', penaltyNotes: '' };
                                const nextPenalty = (Number(current.penalty) || 0) + picked.points;
                                const nextNotes = current.penaltyNotes
                                  ? `${current.penaltyNotes}; ${picked.item} (-${picked.points})`
                                  : `${picked.item} (-${picked.points})`;
                                return {
                                  ...prev,
                                  [t.id]: {
                                    ...current,
                                    penalty: String(nextPenalty),
                                    penaltyNotes: nextNotes,
                                  },
                                };
                              });
                            }}
                            className="input-gamer w-36 py-1 text-[11px]"
                          >
                            <option value="">+ Add Penalty</option>
                            {PENALTY_ITEMS.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.item} (−{p.points})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td
                          className={`py-2.5 px-3 text-center font-display text-lg tabular-nums ${
                            total < 0 ? 'text-red-400' : 'text-gold-gradient'
                          }`}
                        >
                          {total}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB: EMAIL LOGS ================= */}
      {tab === 'emails' && (
        <div className="card-gamer clip-angled-sm overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-gold-500/20 bg-obsidian-950 font-condensed tracking-widest text-gold-300 uppercase">
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Tries</th>
                <th className="py-3 px-4">Error</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {emailLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 text-zinc-200">{log.recipient_email}</td>
                  <td className="py-3 px-4 text-zinc-400 uppercase">{log.event_type}</td>
                  <td className="py-3 px-4 text-zinc-400 uppercase">{log.provider}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        log.status === 'sent'
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                          : 'border-red-400/50 bg-red-500/15 text-red-200'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-zinc-300 tabular-nums">{log.attempts}</td>
                  <td className="py-3 px-4 text-red-300 max-w-[200px] truncate">{log.error_message || '—'}</td>
                  <td className="py-3 px-4 text-right">
                    {log.status !== 'sent' && (
                      <button
                        type="button"
                        disabled={busyId === log.id}
                        onClick={() => handleRetryEmail(log.id)}
                        className="btn-outline-gold clip-angled-sm px-3 py-1 text-[10px]"
                      >
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {emailLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400">
                    No email logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <form onSubmit={handleRejectSubmit} className="card-gamer clip-angled max-w-md w-full p-6 space-y-4">
            <h3 className="font-serifTitle text-xl text-red-300 uppercase">
              Reject {rejectTarget.team_name}
            </h3>
            <p className="text-xs text-zinc-400">
              This reason will be saved and emailed to <strong>{rejectTarget.captain_email}</strong> with instructions on how to correct and resubmit.
            </p>
            <textarea
              required
              minLength={5}
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Payment UTR not found in bank statement / Duplicate player UID"
              className="input-gamer text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="rounded bg-red-600 px-5 py-2 font-condensed text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500"
              >
                Send Rejection Email
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
