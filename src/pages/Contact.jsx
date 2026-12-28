import { Phone, Instagram, MessageCircle, MapPin, Shield } from 'lucide-react';
import { TOURNAMENT } from '../lib/constants';
import Reveal from '../components/Reveal';

export default function Contact() {
  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Organisers — {TOURNAMENT.organiser}
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Contact Us
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400">
          Need help with registration, payment verification, or roster corrections? Reach our organisers directly.
        </p>
        <div className="gold-divider mx-auto mt-5 w-40" />
      </Reveal>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {TOURNAMENT.contacts.map((c, idx) => (
          <Reveal key={c.tel} delay={idx * 0.08}>
            <a
              href={`tel:${c.tel}`}
              className="card-gamer clip-angled block p-6 text-center group"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/45 bg-gold-500/12 text-gold-300 group-hover:scale-110 transition-transform">
                <Phone className="h-5 w-5" />
              </div>
              <p className="mt-4 text-[11px] font-semibold tracking-[0.25em] text-zinc-400 uppercase">
                Organiser Line {idx + 1}
              </p>
              <p className="mt-1 font-display text-2xl tracking-wider text-gold-100">
                {c.display}
              </p>
              <p className="mt-2 text-xs text-gold-300">Tap to call</p>
            </a>
          </Reveal>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Reveal delay={0.12}>
          <a
            href={TOURNAMENT.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="card-gamer clip-angled flex items-center gap-4 p-6 group"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-emerald-400/45 bg-emerald-500/12 text-emerald-300">
              <MessageCircle className="h-7 w-7" />
            </div>
            <div>
              <h2 className="font-condensed text-xl tracking-wider text-zinc-100 uppercase">
                WhatsApp Updates Group
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Official announcements &amp; Room ID/Password delivery for confirmed teams only.
              </p>
            </div>
          </a>
        </Reveal>

        <Reveal delay={0.18}>
          <a
            href={TOURNAMENT.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="card-gamer clip-angled flex items-center gap-4 p-6 group"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-pink-400/45 bg-pink-500/12 text-pink-300">
              <Instagram className="h-7 w-7" />
            </div>
            <div>
              <h2 className="font-condensed text-xl tracking-wider text-zinc-100 uppercase">
                Instagram ({TOURNAMENT.instagramHandle})
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Follow Team Farretic Esports for posters, highlights, and tournament results.
              </p>
            </div>
          </a>
        </Reveal>
      </div>

      <Reveal delay={0.24} className="mt-8">
        <div className="card-gamer clip-angled-sm flex flex-wrap items-center justify-between gap-4 p-5 text-sm text-zinc-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-gold-400" />
            <span>Tournament Location: <strong className="text-gold-100">Belgavi, Karnataka</strong></span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Shield className="h-4 w-4 text-gold-400" />
            <span>Room credentials are never posted publicly.</span>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
