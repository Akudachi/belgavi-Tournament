import { getSupabaseAdmin } from './supabase.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'Please sign in with Google first.' });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'INVALID_SESSION', message: 'Your session has expired. Please sign in again.' });
    }

    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileErr) {
      return res.status(500).json({ error: 'PROFILE_LOOKUP_FAILED', message: 'Unable to verify user profile.' });
    }

    req.user = {
      id: data.user.id,
      email: (data.user.email || profile?.email || '').toLowerCase(),
      fullName: profile?.full_name || data.user.user_metadata?.full_name || '',
      role: profile?.role || 'captain',
    };
    return next();
  } catch (err) {
    console.error('[auth] requireAuth error:', err.message);
    return res.status(500).json({ error: 'AUTH_ERROR', message: 'Authentication check failed.' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'FORBIDDEN', message: 'Admin access required.' });
  }
  return next();
}
