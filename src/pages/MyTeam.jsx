import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2,
  Users,
  Calendar,
  Shield,
  MessageCircle,
  Instagram,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import {
  TOURNAMENT,
  CURRENT_STAGE_LABELS,
  MATCH_TIMING_PLACEHOLDERS,
  STAGE_LABELS,
} from '../lib/constants';
import StandingsTable from '../components/StandingsTable';
import Reveal from '../components/Reveal';

export default function MyTeam() {
  const [data, setData] = useState(null);
  const [points, setPoints] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeStage, setActiveStage] = useState('GROUP_A');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch('/api/my-team').catch(() => null),
      apiFetch('/api/points').catch(() => null),
    ]).then(([teamRes, pointsRes]) => {
      if (!active) return;
      setData(teamRes);
      setPoints(pointsRes);
      if (teamRes?.team?.group_name === 'B') {
        setActiveStage('GROUP_B');
      } else if (teamRes?.team?.current_stage === 'lcq') {
        setActiveStage('LCQ');
      } else if (teamRes?.team?.current_stage === 'grand_finals') {
        setActiveStage('GRAND_FINALS');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
      </div>
    );
  }

  if (!data?.registered) {
    return (
      <div className="relative z-10 mx-auto max-w-lg px-4 py-16 text-center">
        <div className="card-gamer clip-angled p-8">
          <Users className="mx-auto h-12 w-12 text-gold-400" />
          <h1 className="mt-4 font-serifTitle text-3xl text-gold-gradient uppercase">No Team Yet</h1>
          <p className="mt-2 text-sm text-zinc-400">
            You haven&apos;t registered a squad with this Google account yet.
          </p>
          <Link to="/register" className="btn-gold clip-angled-sm mt-6 px-7 py-3 text-sm">
            Register Your Squad
          </Link>
        </div>
      </div>
    );
  }

  const { team, groupTeams = [], stageSlots = [], currentStageSlot, currentStageKey, settings } = data;
  const displaySlot = currentStageSlot ?? team.room_slot ?? null;
  const timings = settings?.match_timings?.length ? settings.match_timings : MATCH_TIMING_PLACEHOLDERS;

  const statusBadge =
    team.status === 'confirmed'
      ? { icon: CheckCircle2, label: 'Confirmed', cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' }
      : team.status === 'rejected'
      ? { icon: AlertTriangle, label: 'Rejected', cls: 'border-red-400/50 bg-red-500/15 text-red-200' }
      : { icon: Clock, label: 'Pending Verification', cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200' };
  const StatusIcon = statusBadge.icon;

  const currentPoints = points?.[activeStage] || {
    standings: [],
    isProvisional: true,
    savedMatchesCount: 0,
    isLocked: false,
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <Reveal>
        <div className="card-gamer clip-angled p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-condensed text-xs tracking-[0.3em] text-gold-400 uppercase">
                Captain Dashboard
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl tracking-wider text-gold-gradient uppercase">
                {team.team_name}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Captain: <span className="text-zinc-200">{team.captain_name}</span> • {team.captain_email}
              </p>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest ${statusBadge.cls}`}>
              <StatusIcon className="h-4 w-4" />
              {statusBadge.label}
            </span>
          </div>

          {team.status === 'rejected' && (
            <div className="mt-5 rounded-lg border border-red-500/45 bg-red-500/12 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-red-200">
                <strong>Rejection Reason:</strong> {team.rejection_reason || 'Details could not be verified.'}
              </div>
              <Link to="/register" className="btn-gold clip-angled-sm px-4 py-2 text-xs">
                Correct &amp; Resubmit
              </Link>
            </div>
          )}

          {/* Core Status Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-gold-500/25 bg-obsidian-950 p-4">
              <p className="text-[11px] uppercase tracking-widest text-zinc-500">Current Stage</p>
              <p className="mt-1 font-condensed text-2xl tracking-wider text-gold-100 uppercase">
                {CURRENT_STAGE_LABELS[team.current_stage] || team.current_stage}
              </p>
            </div>
            <div className="rounded-lg border border-gold-500/25 bg-obsidian-950 p-4">
              <p className="text-[11px] uppercase tracking-widest text-zinc-500">Assigned Group</p>
              <p className="mt-1 font-condensed text-2xl tracking-wider text-gold-100 uppercase">
                {team.group_name ? `Group ${team.group_name}` : 'Not Assigned Yet'}
              </p>
            </div>
            <div className="rounded-lg border border-gold-400/40 bg-gold-500/10 p-4">
              <p className="text-[11px] uppercase tracking-widest text-gold-300">
                BGMI Room Slot{currentStageKey ? ` (${STAGE_LABELS[currentStageKey]})` : ''}
              </p>
              <p className="mt-1 font-display text-2xl tracking-wider text-gold-gradient">
                {displaySlot ? `Slot #${displaySlot}` : 'TBD'}
              </p>
            </div>
            <div className="rounded-lg border border-gold-500/25 bg-obsidian-950 p-4">
              <p className="text-[11px] uppercase tracking-widest text-zinc-500">Room Credentials</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-amber-200">
                <Lock className="h-4 w-4 shrink-0" />
                Sent on WhatsApp only
              </p>
            </div>
          </div>

          {stageSlots.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-400 uppercase tracking-wider font-semibold">Your Slots by Stage:</span>
              {stageSlots.map((s) => (
                <span
                  key={s.stage}
                  className={`rounded-full border px-3 py-1 font-semibold tabular-nums ${
                    s.stage === currentStageKey
                      ? 'border-gold-400/70 bg-gold-500/20 text-gold-100'
                      : 'border-gold-500/25 bg-obsidian-950 text-zinc-300'
                  }`}
                >
                  {STAGE_LABELS[s.stage]}: Slot #{s.room_slot}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={TOURNAMENT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold clip-angled-sm px-5 py-2 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Official WhatsApp Updates
            </a>
            <a
              href={TOURNAMENT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-gold clip-angled-sm px-5 py-2 text-xs"
            >
              <Instagram className="h-3.5 w-3.5 text-pink-400" /> Instagram
            </a>
          </div>
        </div>
      </Reveal>

      {/* Roster + Group Teams */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <div className="card-gamer clip-angled p-6 h-full">
            <div className="flex items-center gap-2 text-gold-300">
              <Shield className="h-5 w-5" />
              <h2 className="font-condensed text-xl tracking-wider uppercase">Your Registered Squad</h2>
            </div>
            <div className="mt-4 divide-y divide-gold-500/15">
              {(team.players || []).map((p) => (
                <div key={p.slot_number} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-semibold text-zinc-100">{p.ign}</span>
                    {p.is_substitute && (
                      <span className="ml-2 rounded bg-gold-500/20 px-1.5 py-0.5 text-[10px] text-gold-200 uppercase">
                        Sub
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-zinc-400 tabular-nums">UID: {p.uid}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">
              Phone, UTR &amp; player UIDs are private and visible only to you and organisers.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-7">
          <div className="card-gamer clip-angled p-6 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-gold-300">
                <Users className="h-5 w-5" />
                <h2 className="font-condensed text-xl tracking-wider uppercase">
                  {team.group_name ? `All Teams in Group ${team.group_name}` : 'Group Teams'}
                </h2>
              </div>
              {team.group_name && (
                <span className="text-xs text-zinc-400">{groupTeams.length} squads</span>
              )}
            </div>
            {groupTeams.length === 0 ? (
              <p className="mt-6 text-sm text-zinc-400">
                Groups A and B will appear here once organisers complete group assignment.
              </p>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {groupTeams.map((gt, idx) => (
                  <div
                    key={gt.id}
                    className={`flex items-center justify-between gap-2.5 rounded-md border px-3 py-2 text-sm ${
                      gt.id === team.id
                        ? 'border-gold-400/70 bg-gold-500/15 text-gold-100 font-semibold'
                        : 'border-gold-500/15 bg-obsidian-950/70 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-xs text-gold-400 tabular-nums">{idx + 1}.</span>
                      <span className="truncate">{gt.team_name}</span>
                    </div>
                    {gt.room_slot && (
                      <span className="shrink-0 rounded border border-gold-400/40 bg-obsidian-950 px-2 py-0.5 text-[10px] font-semibold text-gold-300 tabular-nums">
                        Slot {gt.room_slot}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {/* Match Timings Placeholders */}
      <Reveal delay={0.1}>
        <div className="card-gamer clip-angled p-6">
          <div className="flex items-center gap-2 text-gold-300">
            <Calendar className="h-5 w-5" />
            <h2 className="font-condensed text-xl tracking-wider uppercase">Match Timings</h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {timings.map((item) => (
              <div key={item.stage} className="rounded-lg border border-gold-500/20 bg-obsidian-950 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-300">
                  {item.date}
                </p>
                <p className="mt-1 font-semibold text-zinc-100 text-sm">{item.label}</p>
                <p className="mt-1.5 text-xs text-zinc-400">{item.time}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Embedded Points Table */}
      <Reveal delay={0.12}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serifTitle text-2xl text-gold-gradient uppercase">Points Table</h2>
            <div className="flex flex-wrap gap-2">
              {['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setActiveStage(st)}
                  className={`clip-angled-sm px-3.5 py-1.5 font-condensed text-xs tracking-wider uppercase ${
                    activeStage === st
                      ? 'btn-gold'
                      : 'border border-gold-500/35 bg-obsidian-900 text-zinc-300 hover:text-gold-200'
                  }`}
                >
                  {STAGE_LABELS[st]}
                </button>
              ))}
            </div>
          </div>
          <StandingsTable
            stage={activeStage}
            standings={currentPoints.standings}
            isProvisional={currentPoints.isProvisional}
            savedMatchesCount={currentPoints.savedMatchesCount}
            isLocked={currentPoints.isLocked}
            highlightTeamId={team.id}
          />
        </div>
      </Reveal>
    </div>
  );
}
