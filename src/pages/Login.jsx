import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, AlertCircle, Loader2 } from 'lucide-react';
import { ASSETS, TOURNAMENT } from '../lib/constants';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { user, signInWithGoogle, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/my-team', { replace: true });
    }
  }, [user, navigate]);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle('/register');
    } catch (err) {
      setError(err.message || 'Google sign-in failed.');
      setBusy(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto max-w-md px-4 py-16 sm:py-24">
      <div className="card-gamer clip-angled p-8 text-center">
        <div className="mx-auto h-20 w-20 overflow-hidden rounded-2xl border-2 border-gold-400/70 bg-black p-1 shadow-gold-sm">
          <img src={ASSETS.logo} alt="Team Farretic Esports" className="h-full w-full rounded-xl object-cover" />
        </div>

        <p className="mt-5 font-condensed text-xs tracking-[0.3em] text-gold-400 uppercase">
          Captain Portal
        </p>
        <h1 className="mt-1 font-serifTitle text-3xl font-bold text-gold-gradient uppercase">
          Sign In
        </h1>
        <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
          One Google login per team, by the squad captain. Used for registration, status updates, and accessing your <strong className="text-gold-200">My Team</strong> dashboard.
        </p>

        {!isSupabaseConfigured && (
          <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-400/45 bg-amber-500/10 p-3 text-left text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Supabase environment keys are not configured yet. Add <code className="text-gold-100">VITE_SUPABASE_URL</code> and{' '}
              <code className="text-gold-100">VITE_SUPABASE_ANON_KEY</code> to enable Google Sign-In.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={busy || !isSupabaseConfigured}
          className="btn-gold clip-angled-sm mt-7 w-full py-3.5 text-sm"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.8 10.2h-9.8v3.9h5.6c-.2 1.3-1.5 3.9-5.6 3.9-3.4 0-6.1-2.8-6.1-6.2s2.8-6.2 6.1-6.2c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 2.9 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2z"
              />
            </svg>
          )}
          Continue with Google
        </button>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <Shield className="h-3.5 w-3.5 text-gold-400" />
          <span>Phone numbers, UIDs &amp; UTRs are kept strictly private.</span>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          Official notifications are sent to your Google email address for {TOURNAMENT.name}.
        </p>
      </div>
    </div>
  );
}
