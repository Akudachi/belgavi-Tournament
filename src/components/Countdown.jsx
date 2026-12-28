import { useEffect, useState } from 'react';
import { TOURNAMENT } from '../lib/constants';

function computeTimeLeft(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, days, hours, minutes, seconds };
}

export default function Countdown({ targetIso = TOURNAMENT.registrationClosesAt }) {
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(targetIso));

  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft(computeTimeLeft(targetIso));
    }, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (timeLeft.diff === 0) {
    return (
      <div className="card-gamer clip-angled-sm inline-flex items-center gap-2 px-5 py-3 text-sm font-condensed tracking-widest text-red-400 uppercase">
        Registration Closed
      </div>
    );
  }

  const units = [
    { label: 'Days', value: String(timeLeft.days).padStart(2, '0') },
    { label: 'Hours', value: String(timeLeft.hours).padStart(2, '0') },
    { label: 'Mins', value: String(timeLeft.minutes).padStart(2, '0') },
    { label: 'Secs', value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold tracking-[0.25em] text-gold-300 uppercase">
        Registration Closes In
      </p>
      <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-sm">
        {units.map((u) => (
          <div
            key={u.label}
            className="card-gamer clip-angled-sm flex flex-col items-center justify-center py-2.5 px-2"
          >
            <span className="font-display text-2xl sm:text-3xl tracking-wider text-gold-gradient tabular-nums leading-none">
              {u.value}
            </span>
            <span className="mt-1 text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
              {u.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
