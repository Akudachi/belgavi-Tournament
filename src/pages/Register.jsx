import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageCircle,
  Instagram,
  Loader2,
  QrCode,
  Shield,
  UserPlus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../lib/api';
import { TOURNAMENT } from '../lib/constants';
import SlotsCounter from '../components/SlotsCounter';
import Reveal from '../components/Reveal';

const EMPTY_PLAYER = () => ({ ign: '', uid: '' });

export default function Register() {
  const { user, signInWithGoogle, isSupabaseConfigured } = useAuth();
  const [summary, setSummary] = useState(null);
  const [existingTeam, setExistingTeam] = useState(null);
  const [loadingState, setLoadingState] = useState(true);

  const [captainName, setCaptainName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [utr, setUtr] = useState('');
  const [players, setPlayers] = useState([
    EMPTY_PLAYER(),
    EMPTY_PLAYER(),
    EMPTY_PLAYER(),
    EMPTY_PLAYER(),
  ]);
  const [includeSub, setIncludeSub] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedTeam, setSubmittedTeam] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingState(true);
      try {
        const sumPromise = apiFetch('/api/public/summary').catch(() => null);
        const myPromise = user ? apiFetch('/api/my-team').catch(() => null) : Promise.resolve(null);
        const [sum, mine] = await Promise.all([sumPromise, myPromise]);
        if (!active) return;
        setSummary(sum);
        if (mine?.registered && mine.team) {
          setExistingTeam(mine.team);
          if (mine.team.status === 'rejected') {
            // Prefill rejected team for easy correction & resubmission
            setCaptainName(mine.team.captain_name || '');
            setTeamName(mine.team.team_name || '');
            setLeaderPhone(mine.team.leader_phone || '');
            setUtr(mine.team.utr || '');
            const existingPlayers = (mine.team.players || []).map((p) => ({
              ign: p.ign,
              uid: p.uid,
            }));
            if (existingPlayers.length >= 4) {
              setPlayers(existingPlayers);
              setIncludeSub(existingPlayers.length === 5);
            }
          }
        } else if (user) {
          setCaptainName(user.user_metadata?.full_name || '');
        }
      } finally {
        if (active) setLoadingState(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const slotsLeft = summary?.slots_left ?? TOURNAMENT.maxTeams;
  const maxTeams = summary?.max_teams ?? TOURNAMENT.maxTeams;
  const isClosed =
    new Date().getTime() >
    new Date(summary?.registration_closes_at || TOURNAMENT.registrationClosesAt).getTime();

  const handlePlayerChange = (idx, field, value) => {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const toggleSub = () => {
    if (includeSub) {
      setIncludeSub(false);
      setPlayers((prev) => prev.slice(0, 4));
    } else {
      setIncludeSub(true);
      setPlayers((prev) => (prev.length < 5 ? [...prev, EMPTY_PLAYER()] : prev));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        captainName: captainName.trim(),
        teamName: teamName.trim(),
        leaderPhone: leaderPhone.trim(),
        utr: utr.trim(),
        players: players.slice(0, includeSub ? 5 : 4).map((p) => ({
          ign: p.ign.trim(),
          uid: p.uid.trim(),
        })),
      };

      const res = await apiFetch('/api/registrations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSubmittedTeam(res.team);
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your entries.');
    } finally {
      setSubmitting(false);
    }
  };

  // Post-submit confirmation screen
  if (submittedTeam) {
    return (
      <div className="relative z-10 mx-auto max-w-2xl px-4 py-14">
        <div className="card-gamer clip-angled p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-amber-200">
            <Clock className="h-3.5 w-3.5" /> Status: Pending
          </p>
          <h1 className="mt-4 font-serifTitle text-3xl text-gold-gradient uppercase">
            Registration Submitted
          </h1>
          <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
            Your team <strong className="text-gold-200">{submittedTeam.team_name}</strong> is now{' '}
            <strong>Pending</strong> organiser verification. A confirmation email has been sent to{' '}
            <strong className="text-zinc-100">{user?.email}</strong>.
          </p>

          <div className="mt-6 rounded-lg border border-gold-500/30 bg-obsidian-950 p-4 text-xs text-zinc-300">
            Join the official WhatsApp group right away. Room ID and Password will be shared ONLY on WhatsApp to confirmed teams.
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              href={TOURNAMENT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold clip-angled-sm px-6 py-3 text-sm"
            >
              <MessageCircle className="h-4 w-4" /> Join WhatsApp Updates
            </a>
            <a
              href={TOURNAMENT.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-gold clip-angled-sm px-6 py-3 text-sm"
            >
              <Instagram className="h-4 w-4 text-pink-400" /> Follow Instagram
            </a>
          </div>
          <div className="mt-6">
            <Link to="/my-team" className="text-sm text-gold-300 hover:text-gold-200 underline underline-offset-4">
              Go to My Team Dashboard →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal className="text-center">
        <p className="font-condensed text-xs tracking-[0.35em] text-gold-400 uppercase">
          Entry Fee ₹300 Per Team
        </p>
        <h1 className="mt-2 font-serifTitle text-4xl sm:text-5xl font-bold tracking-wider text-gold-gradient uppercase">
          Team Registration
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-400">
          One Google login per squad captain. Closes{' '}
          <strong className="text-gold-200">{TOURNAMENT.registrationClosesLabel}</strong>.
        </p>
        <div className="gold-divider mx-auto mt-5 w-40" />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-12 items-start">
        {/* Left column: QR + Slots */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <SlotsCounter slotsLeft={slotsLeft} maxTeams={maxTeams} loading={loadingState} />

          <div className="card-gamer clip-angled p-5 text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-condensed tracking-[0.22em] text-gold-300 uppercase">
              <QrCode className="h-4 w-4" /> Scan to Pay Entry Fee
            </div>
            <div className="mt-3 overflow-hidden rounded-lg border border-gold-400/50 bg-black p-2">
              <img
                src={TOURNAMENT.paymentQrUrl}
                alt="PhonePe UPI Payment QR Code — ₹300 per team"
                className="mx-auto w-full max-w-[260px] rounded object-contain"
              />
            </div>
            <div className="mt-3 font-display text-2xl tracking-wider text-gold-gradient">
              ₹300 per team
            </div>
            {TOURNAMENT.paymentUpiId && (
              <p className="mt-1 text-xs text-zinc-300">
                UPI ID: <code className="text-gold-200">{TOURNAMENT.paymentUpiId}</code>
              </p>
            )}
            <p className="mt-2 text-[11px] text-zinc-500">
              After paying ₹300, enter the exact 12-digit UTR / transaction reference number in the form.
            </p>
          </div>
        </div>

        {/* Right column: Auth Gate / Status / Form */}
        <div className="lg:col-span-8">
          {!user ? (
            <div className="card-gamer clip-angled p-8 text-center">
              <Shield className="mx-auto h-12 w-12 text-gold-400" />
              <h2 className="mt-4 font-serifTitle text-2xl text-gold-100 uppercase">
                Sign In With Google First
              </h2>
              <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
                To enforce one login per team and send registration, approval, or rejection emails to the captain, sign in with your Google account.
              </p>
              <button
                type="button"
                disabled={!isSupabaseConfigured}
                onClick={() => signInWithGoogle('/register')}
                className="btn-gold clip-angled-sm mt-6 px-7 py-3 text-sm"
              >
                Continue with Google
              </button>
              {!isSupabaseConfigured && (
                <p className="mt-3 text-xs text-amber-300">
                  Configure Supabase env variables to enable Google Sign-In.
                </p>
              )}
            </div>
          ) : loadingState ? (
            <div className="card-gamer clip-angled flex items-center justify-center py-24">
              <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
            </div>
          ) : existingTeam && existingTeam.status !== 'rejected' ? (
            <div className="card-gamer clip-angled p-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-gold-300" />
              <h2 className="mt-4 font-serifTitle text-2xl text-gold-gradient uppercase">
                Already Registered
              </h2>
              <p className="mt-2 text-sm text-zinc-300">
                Your team <strong className="text-gold-200">{existingTeam.team_name}</strong> is currently{' '}
                <span className="uppercase font-semibold text-amber-200">{existingTeam.status}</span>.
              </p>
              <p className="mt-2 text-xs text-zinc-400">
                One Google account can hold one team registration.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/my-team" className="btn-gold clip-angled-sm px-6 py-2.5 text-sm">
                  View My Team
                </Link>
                <a
                  href={TOURNAMENT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-gold clip-angled-sm px-5 py-2.5 text-sm"
                >
                  WhatsApp Updates
                </a>
              </div>
            </div>
          ) : isClosed ? (
            <div className="card-gamer clip-angled p-8 text-center">
              <AlertTriangle className="mx-auto h-12 w-12 text-red-400" />
              <h2 className="mt-4 font-serifTitle text-2xl text-red-300 uppercase">
                Registration Closed
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Registration closed on {TOURNAMENT.registrationClosesLabel}.
              </p>
            </div>
          ) : slotsLeft === 0 && !existingTeam ? (
            <div className="card-gamer clip-angled p-8 text-center">
              <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
              <h2 className="mt-4 font-serifTitle text-2xl text-amber-200 uppercase">
                All 34 Slots Are Full
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                If any pending team is rejected, a slot will automatically reopen here.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="card-gamer clip-angled p-6 sm:p-8 space-y-6">
              {existingTeam?.status === 'rejected' && (
                <div className="rounded-lg border border-red-500/45 bg-red-500/12 p-4 text-sm text-red-200">
                  <p className="font-semibold uppercase tracking-wider text-xs text-red-300">
                    Previous Submission Rejected — Correct &amp; Resubmit
                  </p>
                  <p className="mt-1">
                    <strong>Reason:</strong> {existingTeam.rejection_reason || 'Please verify payment UTR and player UIDs.'}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold-500/20 pb-4">
                <div>
                  <h2 className="font-condensed text-xl tracking-wider text-gold-100 uppercase">
                    {existingTeam?.status === 'rejected' ? 'Resubmit Squad Details' : 'Squad Details'}
                  </h2>
                  <p className="text-xs text-zinc-400">Signed in as {user.email}</p>
                </div>
                <span className="rounded border border-gold-400/35 bg-gold-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-200">
                  ₹300 per team
                </span>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-500/45 bg-red-500/12 p-3 text-sm text-red-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Team & Captain */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
                    Team Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={40}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Belgavi Wolves"
                    className="input-gamer"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
                    Captain Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={60}
                    value={captainName}
                    onChange={(e) => setCaptainName(e.target.value)}
                    placeholder="Full name"
                    className="input-gamer"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
                    Leader Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={leaderPhone}
                    onChange={(e) => setLeaderPhone(e.target.value)}
                    placeholder="10-digit WhatsApp mobile"
                    className="input-gamer"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gold-200">
                    12-Digit Payment UTR *
                  </label>
                  <input
                    required
                    inputMode="numeric"
                    pattern="[0-9]{12}"
                    maxLength={12}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="e.g. 401234567890"
                    className="input-gamer tracking-widest tabular-nums"
                  />
                </div>
              </div>

              {/* Players 1-4 (+ optional 5th) */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-condensed text-lg tracking-wider text-gold-100 uppercase">
                    Player Roster (4 Required + 1 Optional Sub)
                  </h3>
                  <button
                    type="button"
                    onClick={toggleSub}
                    className="inline-flex items-center gap-1.5 rounded border border-gold-400/40 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-200 hover:bg-gold-500/15"
                  >
                    {includeSub ? (
                      <>
                        <Trash2 className="h-3.5 w-3.5 text-red-300" /> Remove Sub
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" /> Add 5th Player (Optional)
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-3">
                  {players.slice(0, includeSub ? 5 : 4).map((p, idx) => (
                    <div
                      key={idx}
                      className="grid gap-3 rounded-lg border border-gold-500/20 bg-obsidian-950/70 p-3 sm:grid-cols-12 items-center"
                    >
                      <div className="sm:col-span-2 text-xs font-condensed uppercase tracking-wider text-gold-300">
                        {idx === 4 ? 'Sub (5)' : `Player ${idx + 1}`}
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          required
                          minLength={2}
                          maxLength={32}
                          value={p.ign}
                          onChange={(e) => handlePlayerChange(idx, 'ign', e.target.value)}
                          placeholder="In-Game Name (IGN)"
                          className="input-gamer py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          required
                          inputMode="numeric"
                          pattern="[0-9]{6,16}"
                          value={p.uid}
                          onChange={(e) =>
                            handlePlayerChange(idx, 'uid', e.target.value.replace(/\D/g, '').slice(0, 16))
                          }
                          placeholder="BGMI UID (digits only)"
                          className="input-gamer py-2 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gold-500/20 pt-5">
                <p className="text-[11px] text-zinc-500 max-w-sm">
                  Duplicate team names, UTRs, and BGMI UIDs are blocked automatically. Room IDs are shared only via WhatsApp to confirmed teams.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold clip-angled-sm px-8 py-3.5 text-sm"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {existingTeam?.status === 'rejected' ? 'Resubmit Registration' : 'Submit Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
