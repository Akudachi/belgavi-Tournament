import { Link } from 'react-router-dom';
import { Users, Zap, Trophy, ArrowRight, RotateCcw } from 'lucide-react';
import { ASSETS } from '../lib/constants';
import Reveal from '../components/Reveal';

const STAGES = [
  {
    date: '22 Jan 2027',
    title: 'Group Stage',
    badge: '34 Squads → 2 Groups',
    icon: Users,
    points: [
      '34 confirmed teams divided into Group A (17) and Group B (17)',
      '3 matches per group (6 total Group Stage lobbies)',
      'Top 6 teams from Group A and Top 6 from Group B qualify DIRECTLY to Grand Finals (12 teams)',
      'Remaining 11 teams from each group (22 teams total) drop to Last Chance Qualifiers',
    ],
  },
  {
    date: '23 Jan 2027',
    title: 'Last Chance Qualifiers (LCQ)',
    badge: '22 Squads → Top 4',
    icon: Zap,
    points: [
      'Remaining 11 teams from Group A + 11 from Group B battle in one lobby',
      '3 decisive matches',
      'Top 4 teams advance to join the 12 direct finalists in the Grand Finals',
      'Ranks 5–22 are eliminated',
    ],
  },
  {
    date: '24 Jan 2027',
    title: 'Grand Finals',
    badge: '16 Squads → Top 3 Win',
    icon: Trophy,
    points: [
      '12 direct qualifiers + 4 LCQ winners = 16 finalists',
      'Fresh start: ALL 16 teams start from ZERO points',
      '3 championship matches decide the winners',
      '1st ₹3,000 • 2nd ₹1,800 • 3rd ₹1,200 (₹6,000 total prize pool)',
    ],
  },
];

export default function Roadmap() {
  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Tournament Structure
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Roadmap
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-zinc-400">
          From 34 squads on Day 1 to 16 finalists battling for the ₹6,000 prize pool.
        </p>
        <div className="gold-divider mx-auto mt-5 w-44" />
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 items-start">
        {/* Timeline */}
        <div className="lg:col-span-7 relative">
          <div className="absolute left-6 top-6 bottom-6 w-px bg-gradient-to-b from-gold-400 via-gold-500/50 to-gold-400/20 hidden sm:block" />
          <div className="space-y-6">
            {STAGES.map((stage, i) => (
              <Reveal key={stage.title} delay={i * 0.1}>
                <div className="relative sm:pl-16">
                  <div className="hidden sm:flex absolute left-0 top-6 h-12 w-12 items-center justify-center rounded-full border-2 border-gold-400 bg-obsidian-950 text-gold-300 shadow-gold-sm">
                    <stage.icon className="h-5 w-5" />
                  </div>
                  <div className="card-gamer clip-angled p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-gold-400/45 bg-gold-500/12 px-3 py-1 font-condensed text-xs tracking-widest text-gold-200 uppercase">
                        {stage.date}
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        {stage.badge}
                      </span>
                    </div>
                    <h2 className="mt-4 font-condensed text-2xl sm:text-3xl tracking-wider text-zinc-100 uppercase">
                      {stage.title}
                    </h2>
                    <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
                      {stage.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.25} className="mt-8">
            <div className="card-gamer clip-angled-sm flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">
                <RotateCcw className="h-5 w-5 text-gold-400 shrink-0" />
                <p className="text-xs sm:text-sm text-zinc-300">
                  Tie-break order in every stage: <strong className="text-gold-200">Total Points → WWCD → Position Points → Kills</strong>.
                </p>
              </div>
              <Link to="/register" className="btn-gold clip-angled-sm px-5 py-2.5 text-xs">
                Register Squad <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Attached Roadmap Poster */}
        <Reveal delay={0.12} className="lg:col-span-5">
          <div className="card-gamer clip-angled p-2 shadow-gold-glow sticky top-24">
            <img
              src={ASSETS.posterRoadmap}
              alt="Official Tournament Roadmap Poster"
              className="w-full rounded-sm object-cover"
            />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
