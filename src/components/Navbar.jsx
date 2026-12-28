import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ASSETS, TOURNAMENT } from '../lib/constants';
import { useAuth } from '../contexts/AuthContext';

/**
 * Public Navigation Bar.
 * IMPORTANT: Strictly NO admin button or link anywhere in public navigation.
 */
const PUBLIC_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/prizes', label: 'Prizes' },
  { to: '/rules', label: 'Rules' },
  { to: '/points', label: 'Points Table' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gold-500/25 bg-obsidian-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setOpen(false)}>
          <div className="h-10 w-10 overflow-hidden rounded-lg border border-gold-400/60 bg-black shadow-gold-sm transition-transform group-hover:scale-105">
            <img src={ASSETS.logo} alt="Team Farretic Esports" className="h-full w-full object-cover" />
          </div>
          <div className="leading-none">
            <div className="font-display text-lg tracking-wider text-gold-gradient uppercase">
              {TOURNAMENT.name}
            </div>
            <div className="mt-0.5 text-[10px] font-medium tracking-[0.22em] text-zinc-400 uppercase">
              {TOURNAMENT.organiser}
            </div>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3 py-2 font-condensed text-sm tracking-wider uppercase transition-colors ${
                  isActive
                    ? 'text-gold-300 border-b-2 border-gold-400'
                    : 'text-zinc-300 hover:text-gold-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <>
              <Link to="/my-team" className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                My Team
              </Link>
              <Link to="/register" className="btn-gold clip-angled-sm px-4 py-2 text-xs">
                Register
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md p-2 text-zinc-400 hover:bg-obsidian-800 hover:text-gold-200 transition-colors"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-outline-gold clip-angled-sm px-4 py-2 text-xs">
                Login
              </Link>
              <Link to="/register" className="btn-gold clip-angled-sm px-5 py-2 text-xs">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex lg:hidden items-center justify-center rounded-md border border-gold-500/35 p-2 text-gold-200 hover:bg-obsidian-800"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-gold-500/20 bg-obsidian-950/98 lg:hidden"
          >
            <div className="flex flex-col space-y-1 px-4 py-4">
              {PUBLIC_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2.5 font-condensed text-base tracking-wider uppercase ${
                      isActive ? 'bg-gold-500/15 text-gold-300' : 'text-zinc-200 hover:bg-obsidian-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="gold-divider my-2" />
              {user ? (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    to="/my-team"
                    onClick={() => setOpen(false)}
                    className="btn-outline-gold clip-angled-sm px-4 py-2.5 text-sm"
                  >
                    My Team
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="btn-gold clip-angled-sm px-4 py-2.5 text-sm"
                  >
                    Register / Status
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 rounded-md border border-zinc-700 px-4 py-2 text-xs uppercase tracking-wider text-zinc-300"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setOpen(false)}
                    className="btn-outline-gold clip-angled-sm px-4 py-2.5 text-sm"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setOpen(false)}
                    className="btn-gold clip-angled-sm px-4 py-2.5 text-sm"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
