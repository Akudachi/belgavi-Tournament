import { Trophy, Medal, Lock, AlertTriangle } from 'lucide-react';

const STATUS_BADGES = {
  direct_finals: { label: 'Finals', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  lcq: { label: 'LCQ', cls: 'bg-amber-500/15 text-amber-200 border-amber-500/40' },
  finals_from_lcq: { label: 'Qualified', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  eliminated: { label: 'Eliminated', cls: 'bg-red-500/15 text-red-300 border-red-500/35' },
  champion: { label: '1st • Champion', cls: 'bg-gold-500/25 text-gold-100 border-gold-400/70' },
  runner_up: { label: '2nd • Runner-Up', cls: 'bg-zinc-300/15 text-zinc-200 border-zinc-400/50' },
  third_place: { label: '3rd • Bronze', cls: 'bg-orange-600/20 text-orange-200 border-orange-500/50' },
};

export default function StandingsTable({
  stage,
  standings = [],
  isProvisional = true,
  savedMatchesCount = 0,
  isLocked = false,
  highlightTeamId = null,
}) {
  return (
    <div className="card-gamer clip-angled overflow-hidden">
      {/* Table Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-500/25 bg-obsidian-950/90 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 text-xs font-condensed tracking-widest uppercase text-zinc-300">
          <span>Matches Saved:</span>
          <span className="text-gold-300 font-bold">{savedMatchesCount} / 3</span>
          {isLocked && (
            <span className="inline-flex items-center gap-1 rounded border border-zinc-600 bg-zinc-800/70 px-2 py-0.5 text-[10px] text-zinc-300">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
        </div>
        <div>
          {isProvisional ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-amber-200 uppercase">
              <AlertTriangle className="h-3.5 w-3.5" /> Provisional
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold tracking-wider text-emerald-200 uppercase">
              <Trophy className="h-3.5 w-3.5" /> Final Standings
            </span>
          )}
        </div>
      </div>

      {standings.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-zinc-400">
          No standings published for this stage yet. Scores appear once teams are assigned and matches are saved.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-gold-500/20 bg-obsidian-900/90 text-[11px] font-condensed tracking-[0.18em] text-gold-300 uppercase">
                <th className="py-3 pl-4 pr-2 sm:pl-6">#</th>
                <th className="py-3 px-2">Team</th>
                <th className="py-3 px-2 text-center">M</th>
                <th className="py-3 px-2 text-center">WWCD</th>
                <th className="py-3 px-2 text-center">Pos Pts</th>
                <th className="py-3 px-2 text-center">Kills</th>
                <th className="py-3 px-2 text-center">Pen</th>
                <th className="py-3 px-2 text-center">Total</th>
                <th className="py-3 pl-2 pr-4 text-right sm:pr-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {standings.map((row) => {
                const isOwn = highlightTeamId && row.team_id === highlightTeamId;
                const isTop3Finals = stage === 'GRAND_FINALS' && row.rank <= 3;
                const badge = STATUS_BADGES[row.qualification_status];

                const rowTint = isOwn
                  ? 'bg-gold-500/15'
                  : isTop3Finals && row.rank === 1
                  ? 'bg-gold-500/12'
                  : isTop3Finals && row.rank === 2
                  ? 'bg-zinc-400/10'
                  : isTop3Finals && row.rank === 3
                  ? 'bg-orange-700/10'
                  : 'hover:bg-obsidian-800/60';

                return (
                  <tr key={`${row.stage}-${row.team_id}`} className={`${rowTint} transition-colors`}>
                    <td className="py-3 pl-4 pr-2 sm:pl-6 font-display text-base text-gold-200 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        {isTop3Finals && row.rank === 1 && <Trophy className="h-4 w-4 text-gold-400" />}
                        {isTop3Finals && row.rank === 2 && <Medal className="h-4 w-4 text-zinc-300" />}
                        {isTop3Finals && row.rank === 3 && <Medal className="h-4 w-4 text-orange-400" />}
                        {row.rank}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-semibold text-zinc-100">
                      {row.team_name}
                      {isOwn && (
                        <span className="ml-2 rounded bg-gold-400/20 px-1.5 py-0.5 text-[10px] font-bold text-gold-200 uppercase">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center text-zinc-300 tabular-nums">{row.matches_played}</td>
                    <td className="py-3 px-2 text-center text-amber-200 tabular-nums font-semibold">{row.wwcd}</td>
                    <td className="py-3 px-2 text-center text-zinc-300 tabular-nums">{row.position_points}</td>
                    <td className="py-3 px-2 text-center text-zinc-300 tabular-nums">{row.kills}</td>
                    <td className="py-3 px-2 text-center tabular-nums font-semibold">
                      {(Number(row.penalty) || 0) > 0 ? (
                        <span className="text-red-400">−{row.penalty}</span>
                      ) : (
                        <span className="text-zinc-600">0</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-center font-display text-lg tracking-wider text-gold-gradient tabular-nums">
                      {row.total_points}
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right sm:pr-6">
                      {badge ? (
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.cls}`}>
                          {badge.label}
                        </span>
                      ) : (
                        <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Playing</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="border-t border-gold-500/15 bg-obsidian-950/70 px-4 py-2.5 text-[11px] text-zinc-500 sm:px-6">
        Total = Kills + Position Points − Penalties (1 kill = 1 pt; 1st–7th = 10, 6, 5, 4, 3, 2, 1; 8th+ = 0). Tie-break: Total → WWCD → Position Points → Kills.
        {stage === 'GRAND_FINALS' && ' Grand Finals start from zero for all 16 teams.'}
      </div>
    </div>
  );
}
