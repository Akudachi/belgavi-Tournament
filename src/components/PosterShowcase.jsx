import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize2, X } from 'lucide-react';
import { POSTERS } from '../lib/constants';
import Reveal from './Reveal';

export default function PosterShowcase() {
  const [selected, setSelected] = useState(null);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Official Tournament Artwork
        </p>
        <h2 className="mt-2 font-serifTitle text-3xl sm:text-4xl font-bold tracking-wider text-gold-gradient uppercase">
          Featured Posters
        </h2>
        <div className="gold-divider mx-auto mt-4 w-40" />
      </Reveal>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {POSTERS.map((poster, i) => (
          <Reveal key={poster.id} delay={i * 0.08}>
            <button
              type="button"
              onClick={() => setSelected(poster)}
              className="card-gamer clip-angled group block w-full overflow-hidden text-left"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-obsidian-950">
                <img
                  src={poster.src}
                  alt={poster.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/90 via-transparent to-transparent opacity-80" />
                <div className="absolute right-3 top-3 rounded-full border border-gold-400/50 bg-obsidian-950/80 p-2 text-gold-200 opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-4 w-4" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h3 className="font-condensed text-lg tracking-wider text-gold-100 uppercase">
                    {poster.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-300">{poster.subtitle}</p>
                </div>
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] max-w-xl w-full overflow-hidden rounded-xl border border-gold-400/50 bg-obsidian-950 shadow-gold-lg"
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close poster preview"
                className="absolute right-3 top-3 z-10 rounded-full border border-gold-400/50 bg-obsidian-950/90 p-2 text-gold-200 hover:bg-gold-500/20"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={selected.src}
                alt={selected.title}
                className="max-h-[78vh] w-full object-contain bg-black"
              />
              <div className="border-t border-gold-500/25 p-4 text-center">
                <h4 className="font-serifTitle text-lg text-gold-200">{selected.title}</h4>
                <p className="text-xs text-zinc-400 mt-1">{selected.subtitle}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
