import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Users,
  Trophy,
  Ticket,
  Calendar,
  ArrowRight,
  Zap,
  Shield,
  MessageCircle,
  Instagram,
  ChevronRight,
  Download,
} from 'lucide-react';
import { ASSETS, TOURNAMENT } from '../lib/constants';
import { apiFetch } from '../lib/api';
import Countdown from '../components/Countdown';
import SlotsCounter from '../components/SlotsCounter';
import PosterShowcase from '../components/PosterShowcase';
import Reveal from '../components/Reveal';
import { ParachuteDrop } from '../components/AmbientEffects';

export default function Home() {
  const reducedMotion = useReducedMotion();
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/api/public/summary')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        // Fallback gracefully to constants when backend env isn't wired yet
      })
      .finally(() => {
        if (active) setLoadingSummary(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const slotsLeft = summary?.slots_left ?? TOURNAMENT.maxTeams;
  const maxTeams = summary?.max_teams ?? TOURNAMENT.maxTeams;
  const closesAt = summary?.registration_closes_at ?? TOURNAMENT.registrationClosesAt;

  return (
    <div className="relative z-10">
      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden border-b border-gold-500/20">
        {/* Background hero poster atmosphere */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-25 scale-105"
          style={{ backgroundImage: `url(${ASSETS.posterHero})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-950/90 via-obsidian-900/82 to-obsidian-950" />
        <div className="absolute inset-0 grid-overlay opacity-35" />

        {/* Parachute animation accent */}
        <ParachuteDrop className="hidden md:block absolute right-8 top-12 lg:right-20 lg:top-14 h-28 w-24 lg:h-36 lg:w-32 opacity-80" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <motion.div
                initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2.5 rounded-full border border-gold-400/45 bg-obsidian-950/80 px-4 py-1.5 backdrop-blur-sm"
              >
                <img
                  src={ASSETS.logo}
                  alt="Team Farretic Esports"
                  className="h-5 w-5 rounded object-cover border border-gold-400/50"
                />
                <span className="font-condensed text-xs tracking-[0.25em] text-gold-200 uppercase">
                  {TOURNAMENT.organiser} Presents
                </span>
              </motion.div>

              <motion.h1
                initial={reducedMotion ? undefined : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="mt-5 font-display text-5xl sm:text-6xl lg:text-7xl tracking-wider uppercase leading-[0.95]"
              >
                <span className="text-zinc-100 block">Belgavi</span>
                <span className="text-gold-gradient block">Battlegrounds</span>
              </motion.h1>

              <motion.p
                initial={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 font-serifTitle text-base sm:text-lg tracking-[0.3em] text-gold-200 uppercase"
              >
                {TOURNAMENT.tagline}
              </motion.p>

              <p className="mt-4 max-w-xl text-sm sm:text-base text-zinc-300 leading-relaxed">
                34 squads drop into Belgavi&apos;s ultimate BGMI showdown across 3 intense days —
                Group Stage, Last Chance Qualifiers, and Grand Finals for a{' '}
                <strong className="text-gold-200">₹6,000 Prize Pool</strong>.
              </p>

              {/* CTAs */}
              <div className="mt-7 flex flex-wrap gap-3.5">
                <Link to="/register" className="btn-gold clip-angled-sm px-7 py-3.5 text-sm sm:text-base">
                  Register Your Squad
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/points" className="btn-outline-gold clip-angled-sm px-6 py-3.5 text-sm sm:text-base">
                  View Points Table
                </Link>
                <a
                  href={ASSETS.ruleBookPdf}
                  download="Belgavi-Battlegrounds-Official-Rule-Book.pdf"
                  className="btn-outline-gold clip-angled-sm px-5 py-3.5 text-sm"
                >
                  <Download className="h-4 w-4" />
                  Rule Book PDF
                </a>
              </div>

              {/* Countdown + Slots Left */}
              <div className="mt-9 grid gap-5 sm:grid-cols-2 items-start">
                <Countdown targetIso={closesAt} />
                <SlotsCounter slotsLeft={slotsLeft} maxTeams={maxTeams} loading={loadingSummary} />
              </div>
            </div>

            {/* Right Featured Hero Poster */}
            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="lg:col-span-5"
            >
              <div className="relative mx-auto max-w-md">
                <div className="pointer-events-none absolute -inset-3 rounded-2xl bg-[radial-gradient(circle,rgba(216,171,78,0.28),transparent_70%)] blur-xl" />
                <div className="relative card-gamer clip-angled overflow-hidden p-2 shadow-gold-lg">
                  <img
                    src={ASSETS.posterHero}
                    alt="Belgavi Battlegrounds Official Poster"
                    className="w-full rounded-sm object-cover"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================= KEY INFO STRIP ================= */}
      <section className="mx-auto max-w-7xl px-4 -mt-6 relative z-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {[
            { icon: Users, label: 'Total Teams', value: '34 Squads' },
            { icon: Ticket, label: 'Entry Fee', value: '₹300 / Team' },
            { icon: Trophy, label: 'Prize Pool', value: '₹6,000' },
            { icon: Calendar, label: 'Reg. Closes', value: '13 Jan 2027' },
          ].map((stat, idx) => (
            <Reveal key={stat.label} delay={idx * 0.06}>
              <div className="card-gamer clip-angled-sm flex items-center gap-3 p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gold-400/40 bg-gold-500/10 text-gold-300">
                  <stat.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-zinc-400 uppercase">
                    {stat.label}
                  </p>
                  <p className="font-display text-lg sm:text-xl tracking-wide text-gold-100">
                    {stat.value}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= FEATURED POSTERS GALLERY ================= */}
      <PosterShowcase />

      {/* ================= SCHEDULE / ROADMAP PREVIEW ================= */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
              3-Day Battle Schedule
            </p>
            <h2 className="mt-1 font-serifTitle text-3xl sm:text-4xl font-bold text-gold-gradient uppercase">
              Path to the Crown
            </h2>
          </div>
          <Link to="/roadmap" className="btn-outline-gold clip-angled-sm px-5 py-2 text-xs">
            Full Roadmap <ChevronRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {TOURNAMENT.dates.map((item, idx) => {
            const Icon = idx === 0 ? Users : idx === 1 ? Zap : Trophy;
            return (
              <Reveal key={item.date} delay={idx * 0.08}>
                <div className="card-gamer clip-angled h-full p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-500/10 px-3 py-1 font-condensed text-xs tracking-widest text-gold-200 uppercase">
                      {item.date}
                    </span>
                    <Icon className="h-6 w-6 text-gold-400" />
                  </div>
                  <h3 className="mt-5 font-condensed text-2xl tracking-wider text-zinc-100 uppercase">
                    {item.stage}
                  </h3>
                  <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{item.detail}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ================= PRIZE PREVIEW + SECURITY NOTE ================= */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <Reveal className="lg:col-span-7">
            <div className="card-gamer clip-angled p-6 sm:p-8">
              <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
                Total Prize Pool ₹6,000
              </p>
              <h2 className="mt-1 font-serifTitle text-3xl font-bold text-gold-gradient uppercase">
                Champion Rewards
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {TOURNAMENT.prizes.map((p) => (
                  <div
                    key={p.place}
                    className={`rounded-lg border p-4 text-center ${
                      p.accent === 'gold'
                        ? 'border-gold-400/70 bg-gold-500/12 shadow-gold-sm'
                        : p.accent === 'silver'
                        ? 'border-zinc-400/45 bg-zinc-400/5'
                        : 'border-orange-500/45 bg-orange-600/8'
                    }`}
                  >
                    <div className="font-condensed text-xs tracking-[0.25em] text-zinc-400 uppercase">
                      {p.place} Place
                    </div>
                    <div className="mt-1 font-display text-3xl text-gold-100">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </div>
                    <div className="mt-1 text-[11px] uppercase tracking-wider text-gold-300">
                      {p.label}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/prizes" className="btn-outline-gold clip-angled-sm px-5 py-2.5 text-xs">
                  View Prize Poster
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                  <Shield className="h-4 w-4 text-gold-400" />
                  Room ID &amp; password shared on WhatsApp only
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-5">
            <div className="card-gamer clip-angled p-6 sm:p-8 text-center">
              <h3 className="font-serifTitle text-2xl text-gold-200 uppercase">
                Stay Drop-Ready
              </h3>
              <p className="mt-2 text-sm text-zinc-400">
                Join our official WhatsApp community for room updates, match announcements, and live brackets.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={TOURNAMENT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold clip-angled-sm py-3 text-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  Join WhatsApp Updates
                </a>
                <a
                  href={TOURNAMENT.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-gold clip-angled-sm py-3 text-sm"
                >
                  <Instagram className="h-4 w-4 text-pink-400" />
                  Follow {TOURNAMENT.instagramHandle}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
