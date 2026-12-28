import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ASSETS, LOADING_QUOTES } from '../lib/constants';
import { pingHealth } from '../lib/api';

/**
 * Instant loading screen while Render backend wakes via /health.
 * - Animated logo & progress bar
 * - Exact 5 quotes cycling every 3 seconds
 * - Shows "Enter site" button after 8 seconds so visitors are never stuck
 */
export default function LoadingScreen({ onComplete }) {
  const reducedMotion = useReducedMotion();
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [progress, setProgress] = useState(8);
  const [serverReady, setServerReady] = useState(false);
  const [canForceEnter, setCanForceEnter] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Waking tournament server...');

  // Rotate quotes every 3 seconds
  useEffect(() => {
    const id = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % LOADING_QUOTES.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // Show "Enter site" after 8 seconds unconditionally
  useEffect(() => {
    const timer = setTimeout(() => {
      setCanForceEnter(true);
    }, 8000);
    return () => clearTimeout(timer);
  }, []);

  // Smooth progress ramp while waking Render
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (serverReady) return 100;
        if (prev >= 92) return 92;
        return prev + Math.max(1.2, (92 - prev) * 0.08);
      });
    }, 180);
    return () => clearInterval(interval);
  }, [serverReady]);

  // Ping /health repeatedly until ok
  useEffect(() => {
    let active = true;
    let timer;

    const attemptPing = async () => {
      const ok = await pingHealth(6500);
      if (!active) return;
      if (ok) {
        setServerReady(true);
        setProgress(100);
        setStatusLabel('Arena online — dropping in');
        timer = setTimeout(() => {
          if (active) onComplete();
        }, 650);
      } else {
        setStatusLabel('Server warming up — hang tight');
        timer = setTimeout(attemptPing, 2200);
      }
    };

    // Brief initial paint before checking so animation appears cleanly
    const startTimer = setTimeout(attemptPing, 350);

    return () => {
      active = false;
      clearTimeout(startTimer);
      clearTimeout(timer);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-obsidian-950 px-6 text-center overflow-hidden"
    >
      {/* Ambient radial gold spotlight */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(216,171,78,0.16),transparent_58%)]" />
      <div className="pointer-events-none absolute inset-0 grid-overlay opacity-40" />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        {/* Animated Logo */}
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : {
                  scale: [1, 1.045, 1],
                  filter: [
                    'drop-shadow(0 0 14px rgba(216,171,78,0.35))',
                    'drop-shadow(0 0 32px rgba(233,200,115,0.65))',
                    'drop-shadow(0 0 14px rgba(216,171,78,0.35))',
                  ],
                }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative mb-6"
        >
          <div className="h-28 w-28 overflow-hidden rounded-2xl border-2 border-gold-400/70 bg-black p-1 shadow-gold-lg">
            <img
              src={ASSETS.logo}
              alt="Team Farretic Esports Logo"
              className="h-full w-full rounded-xl object-cover"
            />
          </div>
          {!reducedMotion && (
            <span className="pointer-events-none absolute -inset-3 rounded-3xl border border-gold-400/25 animate-pulse" />
          )}
        </motion.div>

        <p className="font-condensed text-xs tracking-[0.35em] text-gold-300 uppercase">
          Team Farretic Esports
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl tracking-wider text-gold-gradient uppercase">
          Belgavi Battlegrounds
        </h1>

        {/* Quote rotator (every 3s) */}
        <div className="mt-6 min-h-[3.5rem] flex items-center justify-center px-2">
          <AnimatePresence mode="wait">
            <motion.p
              key={quoteIdx}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
              transition={{ duration: 0.4 }}
              className="font-serifTitle text-base sm:text-lg tracking-wide text-gold-100"
            >
              “{LOADING_QUOTES[quoteIdx]}”
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Gold progress bar */}
        <div className="mt-6 w-full max-w-xs">
          <div className="relative h-2 w-full overflow-hidden rounded-full border border-gold-500/40 bg-obsidian-800">
            <motion.div
              className="h-full bg-gold-gradient"
              animate={{ width: `${Math.min(100, progress)}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] uppercase tracking-widest text-zinc-400">
            <span>{statusLabel}</span>
            <span className="font-semibold text-gold-300">{Math.round(progress)}%</span>
          </div>
        </div>

        {/* Escape hatch shown after 8 seconds */}
        <div className="mt-7 min-h-[44px]">
          <AnimatePresence>
            {(canForceEnter || serverReady) && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onClick={onComplete}
                className="btn-gold clip-angled-sm px-7 py-2.5 text-sm"
              >
                Enter site
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
