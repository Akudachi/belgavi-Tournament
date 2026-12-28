import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Loader2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { STAGE_LABELS } from '../lib/constants';
import StandingsTable from '../components/StandingsTable';
import Reveal from '../components/Reveal';

const STAGE_ORDER = ['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'];

export default function PointsTable() {
  const [activeStage, setActiveStage] = useState('GRAND_FINALS');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPoints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/points');
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load points tables.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPoints();
  }, [loadPoints]);

  const current = data?.[activeStage] || {
    standings: [],
    isProvisional: true,
    savedMatchesCount: 0,
    isLocked: false,
  };

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Live Standings
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Points Table
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-400">
          3 matches per stage. Tables show <strong className="text-amber-200">Provisional</strong> until Match 3 is saved.
        </p>
        <div className="gold-divider mx-auto mt-5 w-40" />
      </Reveal>

      {/* Stage tabs + refresh */}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STAGE_ORDER.map((stage) => (
            <button
              key={stage}
              type="button"
              onClick={() => setActiveStage(stage)}
              className={`clip-angled-sm px-4 py-2 font-condensed text-sm tracking-wider uppercase transition-all ${
                activeStage === stage
                  ? 'btn-gold'
                  : 'border border-gold-500/35 bg-obsidian-900 text-zinc-300 hover:border-gold-400 hover:text-gold-200'
              }`}
            >
              {STAGE_LABELS[stage]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={loadPoints}
          disabled={loading}
          className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="mt-6">
        {error && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
            {error}
          </div>
        )}
        {loading && !data ? (
          <div className="card-gamer clip-angled flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
          </div>
        ) : (
          <StandingsTable
            stage={activeStage}
            standings={current.standings}
            isProvisional={current.isProvisional}
            savedMatchesCount={current.savedMatchesCount}
            isLocked={current.isLocked}
          />
        )}
      </div>
    </div>
  );
}
