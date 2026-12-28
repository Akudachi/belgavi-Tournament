import { Link } from 'react-router-dom';
import { Phone, Instagram, MessageCircle, MapPin, Eye } from 'lucide-react';
import { ASSETS, TOURNAMENT } from '../lib/constants';

export default function Footer({ visitorStats }) {
  return (
    <footer className="relative z-10 mt-20 border-t border-gold-500/25 bg-obsidian-950/95">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src={ASSETS.logo}
                alt="Team Farretic Esports Logo"
                className="h-12 w-12 rounded-lg border border-gold-400/50 object-cover"
              />
              <div>
                <h3 className="font-display text-xl tracking-wider text-gold-gradient uppercase">
                  {TOURNAMENT.name}
                </h3>
                <p className="text-xs tracking-[0.2em] text-zinc-400 uppercase">{TOURNAMENT.tagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
              Official BGMI tournament in {TOURNAMENT.location}, organised by{' '}
              <span className="text-gold-200">{TOURNAMENT.organiser}</span>. Room IDs and passwords are shared strictly via WhatsApp to confirmed teams only.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-gold-300">
              <MapPin className="h-3.5 w-3.5" /> {TOURNAMENT.location}, Karnataka
            </div>
          </div>

          {/* Public links (NO admin link!) */}
          <div>
            <h4 className="font-serifTitle text-sm font-semibold tracking-widest text-gold-300 uppercase">
              Tournament Links
            </h4>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm text-zinc-400">
              <li><Link to="/" className="hover:text-gold-200 transition-colors">Home</Link></li>
              <li><Link to="/roadmap" className="hover:text-gold-200 transition-colors">Roadmap</Link></li>
              <li><Link to="/prizes" className="hover:text-gold-200 transition-colors">Prizes</Link></li>
              <li><Link to="/rules" className="hover:text-gold-200 transition-colors">Rules</Link></li>
              <li><Link to="/points" className="hover:text-gold-200 transition-colors">Points Table</Link></li>
              <li><Link to="/register" className="hover:text-gold-200 transition-colors">Register</Link></li>
              <li><Link to="/login" className="hover:text-gold-200 transition-colors">Login</Link></li>
              <li><Link to="/contact" className="hover:text-gold-200 transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Contacts & Socials */}
          <div>
            <h4 className="font-serifTitle text-sm font-semibold tracking-widest text-gold-300 uppercase">
              Contacts &amp; Updates
            </h4>
            <div className="mt-4 space-y-2">
              {TOURNAMENT.contacts.map((c) => (
                <a
                  key={c.tel}
                  href={`tel:${c.tel}`}
                  className="flex items-center gap-2 text-sm text-zinc-300 hover:text-gold-200 transition-colors"
                >
                  <Phone className="h-4 w-4 text-gold-400" />
                  <span>{c.display}</span>
                </a>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={TOURNAMENT.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-gold clip-angled-sm px-3.5 py-2 text-xs"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp
              </a>
              <a
                href={TOURNAMENT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-gold clip-angled-sm px-3.5 py-2 text-xs"
              >
                <Instagram className="h-3.5 w-3.5 text-pink-400" />
                Instagram
              </a>
            </div>
          </div>
        </div>

        <div className="gold-divider my-8" />

        <div className="flex flex-col items-center justify-between gap-3 text-xs text-zinc-500 sm:flex-row">
          <p>© 2026–2027 {TOURNAMENT.organiser}. All rights reserved.</p>
          {visitorStats && (
            <div
              className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-obsidian-900 px-3 py-1 text-[11px] text-gold-200 tabular-nums"
              title="Auto-refreshes live every 10 seconds"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              <Eye className="h-3.5 w-3.5 text-gold-400" />
              <span>
                Today: <strong>{Number(visitorStats.today_visits || 0).toLocaleString('en-IN')}</strong>
                <span className="mx-1.5 text-gold-500/50">•</span>
                Total: <strong>{Number(visitorStats.total_visits || 0).toLocaleString('en-IN')}</strong>
              </span>
            </div>
          )}
          <p className="tracking-widest uppercase text-gold-400/75">{TOURNAMENT.tagline}</p>
        </div>

        <div className="mt-4 border-t border-gold-500/15 pt-4 text-center text-[11px] text-zinc-500">
          Made by{' '}
          <a
            href="https://www.instagram.com/ig_adarshhh.__?knvt=cWEyejRtMDhnYXF6&utm_source=qr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-gold-300 hover:text-gold-200 underline underline-offset-4 transition-colors"
          >
            Adarsh
            <Instagram className="h-3 w-3 text-pink-400" />
          </a>
        </div>
      </div>
    </footer>
  );
}
