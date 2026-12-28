import { ShieldCheck, Info, Lock } from 'lucide-react';
import { RULES_PLACEHOLDERS } from '../lib/constants';
import Reveal from '../components/Reveal';

export default function Rules() {
  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Official Rulebook
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Tournament Rules
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-400">
          Placeholder sections ready for the organisers to insert the finalized official rulebook.
        </p>
        <div className="gold-divider mx-auto mt-5 w-40" />
      </Reveal>

      {/* Notice */}
      <Reveal delay={0.05} className="mt-8">
        <div className="flex items-start gap-3 rounded-lg border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-100">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <p>
            No tournament rules have been invented here. Replace the placeholder bullets in{' '}
            <code className="rounded bg-black/40 px-1.5 py-0.5 text-gold-200">src/lib/constants.js</code>{' '}
            (and Supabase <code className="rounded bg-black/40 px-1.5 py-0.5 text-gold-200">tournament_settings.rules_sections</code>) with your official rulebook before opening registrations.
          </p>
        </div>
      </Reveal>

      <div className="mt-8 space-y-5">
        {RULES_PLACEHOLDERS.map((section, idx) => (
          <Reveal key={section.title} delay={idx * 0.06}>
            <div className="card-gamer clip-angled-sm p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded border border-gold-400/40 bg-gold-500/10 font-display text-gold-300">
                  {idx + 1}
                </div>
                <h2 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
                  {section.title}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-300 leading-relaxed">
                {section.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>

      {/* Room Security Box */}
      <Reveal delay={0.2} className="mt-8">
        <div className="card-gamer clip-angled flex items-start gap-4 p-6 border-gold-400/50">
          <Lock className="mt-0.5 h-6 w-6 shrink-0 text-gold-300" />
          <div>
            <h3 className="font-condensed text-lg tracking-wider text-gold-200 uppercase">
              Room ID &amp; Password Policy
            </h3>
            <p className="mt-1 text-sm text-zinc-300">
              Room ID and Password are NEVER stored or displayed on this website. They are shared exclusively on the official WhatsApp channel to confirmed teams only.
            </p>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
