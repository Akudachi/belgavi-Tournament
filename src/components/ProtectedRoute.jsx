import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Shield, Lock, AlertTriangle, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ASSETS } from '../lib/constants';

function AdminLoginGate({ currentUser, onSignOut }) {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="card-gamer clip-angled p-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 overflow-hidden rounded-xl border-2 border-gold-400/70 bg-black p-1 shadow-gold-sm">
            <img src={ASSETS.logo} alt="Team Farretic Esports" className="h-full w-full rounded-lg object-cover" />
          </div>
          <p className="mt-4 inline-flex items-center gap-1.5 font-condensed text-xs tracking-[0.3em] text-gold-400 uppercase">
            <Lock className="h-3.5 w-3.5" /> Restricted Organiser Portal
          </p>
          <h1 className="mt-1 font-serifTitle text-3xl font-bold text-gold-gradient uppercase">
            Admin Login
          </h1>
        </div>

        {currentUser && (
          <div className="mt-5 rounded-lg border border-amber-400/45 bg-amber-500/10 p-3 text-xs text-amber-100">
            <p>
              Currently signed in as <strong>{currentUser.email}</strong> (not an admin account).
            </p>
            <button
              type="button"
              onClick={onSignOut}
              className="mt-2 inline-flex items-center gap-1 font-semibold text-gold-300 hover:underline"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out first
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/45 bg-red-500/12 p-3 text-xs text-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="input-gamer text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-gamer text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="btn-gold clip-angled-sm w-full py-3 text-sm"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            Sign In to Admin
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-zinc-500">
          <div className="h-px flex-1 bg-gold-500/20" />
          <span>or</span>
          <div className="h-px flex-1 bg-gold-500/20" />
        </div>

        <button
          type="button"
          onClick={() => signInWithGoogle('/admin')}
          className="btn-outline-gold clip-angled-sm w-full py-2.5 text-xs"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading, isAdmin, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
      </div>
    );
  }

  if (requireAdmin) {
    if (!user || !isAdmin) {
      return <AdminLoginGate currentUser={user} onSignOut={signOut} />;
    }
    return children;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
