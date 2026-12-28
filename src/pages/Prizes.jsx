import { Link } from 'react-router-dom';
import { Trophy, Medal, ArrowRight } from 'lucide-react';
import { ASSETS, TOURNAMENT } from '../lib/constants';
import Reveal from '../components/Reveal';

export default function Prizes() {
  const first = TOURNAMENT.prizes[0];
  const second = TOURNAMENT.prizes[1];
  const third = TOURNAMENT.prizes[2];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Belgavi Battlegrounds
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Prize Pool Distribution
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-zinc-400">
          Entry fee ₹300 per team • Total Prize Pool{' '}
          <strong className="text-gold-200">₹6,000</strong>.
        </p>
        <div className="gold-divider mx-auto mt-5 w-44" />
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 items-center">
        {/* Podium Cards */}
        <div className="lg:col-span-7">
          <div className="grid gap-5 sm:grid-cols-3 items-end">
            {/* 2nd Place */}
            <Reveal delay={0.1} className="order-2 sm:order-1">
              <div className="card-gamer clip-angled p-6 text-center border-zinc-400/45 sm:min-h-[220px] flex flex-col justify-center">
                <Medal className="mx-auto h-9 w-9 text-zinc-300" />
                <p className="mt-3 font-condensed text-xs tracking-[0.25em] text-zinc-400 uppercase">
                  2nd Place
                </p>
                <p className="mt-2 font-display text-4xl text-zinc-100">
                  ₹{second.amount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs uppercase tracking-widest text-zinc-400">{second.label}</p>
              </div>
            </Reveal>

            {/* 1st Place */}
            <Reveal delay={0.02} className="order-1 sm:order-2">
              <div className="card-gamer clip-angled p-7 text-center border-gold-400/80 shadow-gold-lg sm:min-h-[265px] flex flex-col justify-center bg-[radial-gradient(circle_at_top,rgba(216,171,78,0.22),rgba(18,16,13,0.96)_65%)]">
                <Trophy className="mx-auto h-12 w-12 text-gold-300 drop-shadow-[0_0_16px_rgba(233,200,115,0.65)]" />
                <p className="mt-3 font-condensed text-sm tracking-[0.28em] text-gold-300 uppercase">
                  1st Place
                </p>
                <p className="mt-2 font-display text-5xl text-gold-gradient">
                  ₹{first.amount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-gold-200">
                  {first.label}
                </p>
              </div>
            </Reveal>

            {/* 3rd Place */}
            <Reveal delay={0.16} className="order-3">
              <div className="card-gamer clip-angled p-6 text-center border-orange-500/45 sm:min-h-[200px] flex flex-col justify-center">
                <Medal className="mx-auto h-8 w-8 text-orange-400" />
                <p className="mt-3 font-condensed text-xs tracking-[0.25em] text-orange-300 uppercase">
                  3rd Place
                </p>
                <p className="mt-2 font-display text-4xl text-orange-100">
                  ₹{third.amount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs uppercase tracking-widest text-orange-300/80">{third.label}</p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.22} className="mt-8">
            <div className="card-gamer clip-angled-sm p-6 text-center">
              <p className="font-condensed text-xs tracking-[0.35em] text-zinc-400 uppercase">
                Total Prize Pool
              </p>
              <p className="mt-1 font-display text-5xl text-gold-gradient">₹6,000</p>
              <p className="mt-2 text-xs text-zinc-400">
                Payout details and verification timing will be announced by Team Farretic Esports after the Grand Finals.
              </p>
              <Link to="/register" className="btn-gold clip-angled-sm mt-5 px-7 py-3 text-sm">
                Claim Your Slot <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>

        {/* Attached Prize Pool Poster */}
        <Reveal delay={0.12} className="lg:col-span-5">
          <div className="card-gamer clip-angled p-2 shadow-gold-glow">
            <img
              src={ASSETS.posterPrizes}
              alt="Belgavi Battlegrounds Prize Pool Poster"
              className="w-full rounded-sm object-cover"
            />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
