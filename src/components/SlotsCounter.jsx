import { Users } from 'lucide-react';
import { TOURNAMENT } from '../lib/constants';

export default function SlotsCounter({ slotsLeft, maxTeams = TOURNAMENT.maxTeams, loading = false }) {
  const safeLeft = slotsLeft ?? maxTeams;
  const taken = Math.max(0, maxTeams - safeLeft);
  const pct = Math.min(100, Math.round((taken / maxTeams) * 100));
  const isLow = safeLeft <= 6 && safeLeft > 0;
  const isFull = safeLeft === 0;

  return (
    <div className="card-gamer clip-angled-sm p-4 max-w-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-condensed tracking-widest uppercase text-gold-300">
          <Users className="h-4 w-4 text-gold-400" />
          <span>Slots Remaining</span>
        </div>
        <span
          className={`text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
            isFull
              ? 'bg-red-500/20 text-red-300 border border-red-500/40'
              : isLow
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50 animate-pulse'
              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
          }`}
        >
          {isFull ? 'Full' : isLow ? 'Filling Fast' : 'Open'}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-display text-4xl tracking-wider text-gold-gradient tabular-nums">
          {loading ? '—' : safeLeft}
        </span>
        <span className="font-condensed text-sm tracking-widest text-zinc-400 uppercase">
          / {maxTeams} slots left
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-obsidian-950 border border-gold-500/25">
        <div
          className="h-full bg-gold-gradient transition-all duration-700"
          style={{ width: `${loading ? 0 : pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-500">
        Pending &amp; confirmed teams hold a slot. Rejected teams do not.
      </p>
    </div>
  );
}
