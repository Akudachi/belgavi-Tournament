import {
  Download,
  FileText,
  ShieldCheck,
  Lock,
  Ban,
  AlertTriangle,
  Camera,
  Gavel,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ASSETS,
  FORMAT_TABLE,
  PENALTY_ITEMS,
  PLACEMENT_TABLE,
  TOURNAMENT,
} from '../lib/constants';
import Reveal from '../components/Reveal';

export default function Rules() {
  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Download PDF Button */}
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Official Rule Book
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Tournament Rules
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-zinc-400">
          Complete rules, official scoring system, banned items &amp; penalties for{' '}
          <strong className="text-gold-200">{TOURNAMENT.name}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={ASSETS.ruleBookPdf}
            download="Belgavi-Battlegrounds-Official-Rule-Book.pdf"
            className="btn-gold clip-angled-sm px-6 py-3 text-sm"
          >
            <Download className="h-4 w-4" />
            Download Rule Book (PDF)
          </a>
          <a
            href={ASSETS.ruleBookPdf}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-gold clip-angled-sm px-5 py-3 text-sm"
          >
            <FileText className="h-4 w-4" />
            Open PDF in New Tab
          </a>
        </div>
        <div className="gold-divider mx-auto mt-6 w-44" />
      </Reveal>

      {/* 1. Tournament Details */}
      <Reveal delay={0.04}>
        <section className="card-gamer clip-angled overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-gold-500/25 bg-obsidian-950/90 px-6 py-4">
            <Trophy className="h-5 w-5 text-gold-400" />
            <h2 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
              1. Tournament Details
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gold-500/15">
                {[
                  ['Teams', '34'],
                  ['Entry Fee', '₹300 per team'],
                  ['Prize Pool', '₹6,000 (1st ₹3,000 • 2nd ₹1,800 • 3rd ₹1,200)'],
                  ['Last Date to Register', '13 January 2027, 11:59 PM IST'],
                  ['Group Stage', '22 January 2027'],
                  ['Last Chance Qualifiers (LCQ)', '23 January 2027'],
                  ['Grand Finals', '24 January 2027'],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td className="px-6 py-3 font-semibold text-gold-200 w-1/2 sm:w-2/5">{label}</td>
                    <td className="px-6 py-3 text-zinc-200">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Reveal>

      {/* 2. Registration */}
      <Reveal delay={0.06}>
        <section className="card-gamer clip-angled-sm p-6">
          <div className="flex items-center gap-2.5 text-gold-200">
            <Users className="h-5 w-5 text-gold-400" />
            <h2 className="font-condensed text-xl tracking-wider uppercase">2. Registration</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
            {[
              'The leader registers on the website with team name, phone number, and IGN and UID of 4 players; 1 additional player is optional.',
              'Pay ₹300 using the QR code and enter the 12-digit UTR number.',
              'A slot is confirmed only after the organisers verify the payment.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {/* 3. Format */}
      <Reveal delay={0.08}>
        <section className="card-gamer clip-angled overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-gold-500/25 bg-obsidian-950/90 px-6 py-4">
            <ShieldCheck className="h-5 w-5 text-gold-400" />
            <h2 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
              3. Format
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead>
                <tr className="border-b border-gold-500/20 bg-obsidian-900 text-[11px] font-condensed tracking-widest text-gold-300 uppercase">
                  <th className="px-6 py-3">Stage</th>
                  <th className="px-4 py-3 text-center">Teams</th>
                  <th className="px-4 py-3 text-center">Matches</th>
                  <th className="px-6 py-3">Qualification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-500/15">
                {FORMAT_TABLE.map((row) => (
                  <tr key={row.stage}>
                    <td className="px-6 py-3 font-semibold text-zinc-100">{row.stage}</td>
                    <td className="px-4 py-3 text-center text-gold-200 tabular-nums">{row.teams}</td>
                    <td className="px-4 py-3 text-center text-zinc-300 tabular-nums">{row.matches}</td>
                    <td className="px-6 py-3 text-zinc-300">{row.qualification}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-gold-500/15 bg-obsidian-950/70 px-6 py-3 text-xs text-amber-200">
            Points do <strong>not</strong> carry over to the Grand Finals — all 16 finalists start from zero.
          </p>
        </section>
      </Reveal>

      {/* 4. Points System & 6. Banned Items side by side on desktop */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.1}>
          <section className="card-gamer clip-angled overflow-hidden h-full">
            <div className="flex items-center justify-between gap-2 border-b border-gold-500/25 bg-obsidian-950/90 px-6 py-4">
              <h2 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
                4. Points System
              </h2>
              <span className="rounded bg-gold-500/15 border border-gold-400/40 px-2.5 py-0.5 text-xs font-semibold text-gold-200">
                1 Kill = 1 Point
              </span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gold-500/20 bg-obsidian-900 text-[11px] font-condensed tracking-widest text-gold-300 uppercase">
                  <th className="px-6 py-2.5 text-left">Placement</th>
                  <th className="px-6 py-2.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-500/10">
                {PLACEMENT_TABLE.map((row) => (
                  <tr key={row.placement}>
                    <td className="px-6 py-2 text-zinc-200">{row.placement}</td>
                    <td className="px-6 py-2 text-right font-display text-lg text-gold-gradient tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-gold-500/20 bg-obsidian-950/80 p-4 text-xs text-zinc-300 space-y-1">
              <p>
                <strong className="text-gold-200">Total = Kill Points + Position Points − Penalties.</strong>
              </p>
              <p>A stage table adds all 3 matches.</p>
              <p>
                <strong className="text-gold-200">Tie-break:</strong> Total → WWCD → Position Points → Kill Points.
              </p>
            </div>
          </section>
        </Reveal>

        <Reveal delay={0.12}>
          <section className="card-gamer clip-angled overflow-hidden h-full border-red-500/35">
            <div className="flex items-center gap-2 border-b border-red-500/30 bg-red-950/35 px-6 py-4">
              <Ban className="h-5 w-5 text-red-400" />
              <h2 className="font-condensed text-xl tracking-wider text-red-200 uppercase">
                6. Banned Items &amp; Penalties
              </h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-red-500/20 bg-obsidian-900 text-[11px] font-condensed tracking-widest text-red-300 uppercase">
                  <th className="px-6 py-2.5 text-left">Item Used</th>
                  <th className="px-6 py-2.5 text-right">Deducted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-500/15">
                {PENALTY_ITEMS.map((row) => (
                  <tr key={row.id}>
                    <td className="px-6 py-3 text-zinc-200">{row.item}</td>
                    <td className="px-6 py-3 text-right font-display text-xl text-red-400 tabular-nums whitespace-nowrap">
                      −{row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-red-500/20 bg-red-950/20 p-4 text-xs text-red-200">
              Penalties are deducted directly from the offending team&apos;s match total and reflected immediately in the live standings.
            </div>
          </section>
        </Reveal>
      </div>

      {/* 5. Room Details */}
      <Reveal delay={0.14}>
        <section className="card-gamer clip-angled-sm flex items-start gap-4 p-6 border-gold-400/50">
          <Lock className="mt-0.5 h-6 w-6 shrink-0 text-gold-300" />
          <div>
            <h2 className="font-condensed text-xl tracking-wider text-gold-200 uppercase">
              5. Room Details
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-zinc-300">
              <li>• Room ID and password are sent on WhatsApp to confirmed teams only (never stored on the website).</li>
              <li>• Do not share them outside your team.</li>
            </ul>
          </div>
        </section>
      </Reveal>

      {/* 7, 8, 9, 10 */}
      <div className="grid gap-6 md:grid-cols-2">
        <Reveal delay={0.16}>
          <section className="card-gamer clip-angled-sm p-6 h-full">
            <div className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="font-condensed text-xl tracking-wider uppercase">
                7. Hacking &amp; Cheating
              </h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-zinc-300">
              <li>• Hacks, cheats and unauthorised third-party apps are prohibited.</li>
              <li>• A team with a player caught cheating is disqualified and gets no prize, even if it has won.</li>
            </ul>
          </section>
        </Reveal>

        <Reveal delay={0.18}>
          <section className="card-gamer clip-angled-sm p-6 h-full">
            <div className="flex items-center gap-2 text-gold-300">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="font-condensed text-xl tracking-wider uppercase">8. Complaints</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-zinc-300">
              <li>• Proof is required: POV, screenshot or video, and the accused player&apos;s name.</li>
              <li>• False allegations without proof are prohibited.</li>
              <li>• The organisers will investigate every complaint.</li>
            </ul>
          </section>
        </Reveal>
      </div>

      <Reveal delay={0.2}>
        <section className="card-gamer clip-angled-sm p-6">
          <div className="flex items-center gap-2 text-amber-200">
            <Camera className="h-5 w-5" />
            <h2 className="font-condensed text-xl tracking-wider uppercase">
              9. Result Screenshots (Mandatory)
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-zinc-300">
            <li>• Send your kills and placement screenshot for each match, the same night and before the points table is released. Next-morning screenshots are not accepted.</li>
            <li>• A team that does not submit on time is left out of the points table and is not eligible for a prize, even if it has won.</li>
            <li>• If the lobby screen shows a wrong rank, tap <strong>Share</strong> and send the detailed summary screen.</li>
          </ul>
        </section>
      </Reveal>

      <Reveal delay={0.22}>
        <section className="card-gamer clip-angled flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3">
            <Gavel className="mt-0.5 h-6 w-6 shrink-0 text-gold-400" />
            <div>
              <h2 className="font-condensed text-xl tracking-wider text-gold-200 uppercase">
                10. Final Decision
              </h2>
              <p className="mt-1 text-sm text-zinc-300">
                The organisers&apos; decision is final in all disputes. Play fair • Respect every team • Good luck!
              </p>
            </div>
          </div>
          <a
            href={ASSETS.ruleBookPdf}
            download="Belgavi-Battlegrounds-Official-Rule-Book.pdf"
            className="btn-gold clip-angled-sm px-5 py-2.5 text-xs"
          >
            <Download className="h-4 w-4" /> Download PDF
          </a>
        </section>
      </Reveal>
    </div>
  );
}
