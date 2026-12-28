import { useReducedMotion } from 'framer-motion';

const EMBERS = [
  { left: '8%', size: 3, delay: '0s', duration: '11s' },
  { left: '19%', size: 2, delay: '2.2s', duration: '14s' },
  { left: '33%', size: 3, delay: '4.1s', duration: '12s' },
  { left: '47%', size: 2, delay: '1.5s', duration: '15s' },
  { left: '61%', size: 3, delay: '3.6s', duration: '10.5s' },
  { left: '74%', size: 2, delay: '0.8s', duration: '13s' },
  { left: '86%', size: 3, delay: '5.2s', duration: '11.5s' },
  { left: '94%', size: 2, delay: '2.9s', duration: '14.5s' },
];

/**
 * Lightweight GPU-only smoke haze + rising gold embers.
 * Minimal DOM count to stay blazing fast on low-end phones.
 */
export default function AmbientEffects() {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle drifting smoke layers */}
      <div className="absolute -bottom-24 -left-1/4 h-[52vh] w-[150%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(216,171,78,0.08),rgba(20,16,12,0.22)_48%,transparent_72%)] blur-3xl animate-smokeDrift" />
      <div
        className="absolute -top-28 -right-1/4 h-[45vh] w-[120%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(224,36,36,0.045),rgba(197,146,51,0.06)_45%,transparent_70%)] blur-3xl animate-smokeDrift"
        style={{ animationDelay: '-12s', animationDuration: '32s' }}
      />

      {/* Rising gold embers */}
      {EMBERS.map((e, i) => (
        <span
          key={i}
          className="absolute -bottom-4 rounded-full bg-gold-300/80 shadow-[0_0_8px_rgba(233,200,115,0.85)] animate-emberRise"
          style={{
            left: e.left,
            width: `${e.size}px`,
            height: `${e.size}px`,
            animationDelay: e.delay,
            animationDuration: e.duration,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Decorative drifting parachute silhouette SVG for the Hero section.
 */
export function ParachuteDrop({ className = '' }) {
  const reducedMotion = useReducedMotion();
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${reducedMotion ? '' : 'animate-floatSlow'} ${className}`}
    >
      <svg viewBox="0 0 120 140" className="w-full h-full drop-shadow-[0_0_16px_rgba(216,171,78,0.4)]">
        {/* Canopy */}
        <path
          d="M14 52 C14 14, 106 14, 106 52 Q92 44 78 52 Q60 44 42 52 Q28 44 14 52 Z"
          fill="#1b1610"
          stroke="#e9c873"
          strokeWidth="2.5"
        />
        <path d="M42 52 C42 28, 52 18, 60 18 C68 18, 78 28, 78 52" fill="none" stroke="#c59233" strokeWidth="1.5" opacity="0.8" />
        {/* Suspension lines */}
        <g stroke="#d8ab4e" strokeWidth="1.1" opacity="0.75">
          <line x1="18" y1="51" x2="56" y2="96" />
          <line x1="42" y1="51" x2="57" y2="96" />
          <line x1="60" y1="47" x2="60" y2="96" />
          <line x1="78" y1="51" x2="63" y2="96" />
          <line x1="102" y1="51" x2="64" y2="96" />
        </g>
        {/* Operator silhouette */}
        <circle cx="60" cy="96" r="5" fill="#f5e1a4" />
        <path d="M54 102 L66 102 L68 118 L63 132 L60 120 L57 132 L52 118 Z" fill="#18140f" stroke="#e9c873" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
