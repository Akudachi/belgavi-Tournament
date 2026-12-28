import crypto from 'node:crypto';
import { Router } from 'express';
import { getSupabaseAdmin } from '../supabase.js';

const router = Router();

/**
 * GET /api/public/summary
 * Safe, non-PII summary for Home page countdown, slots counter, rules & timings placeholders.
 */
router.get('/summary', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('public_tournament_summary')
      .select('*')
      .single();

    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error('[public/summary] error:', err.message);
    return res.status(500).json({ error: 'SUMMARY_FAILED', message: 'Could not load tournament summary.' });
  }
});

/**
 * GET /api/public/stats
 * Returns privacy-safe visitor totals (no IPs or personal data).
 */
router.get('/stats', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc('get_site_visit_stats');
    if (error) throw error;
    return res.json(data || { total_visits: 0, unique_visitors: 0, today_visits: 0 });
  } catch (err) {
    console.error('[public/stats] error:', err.message);
    return res.json({ total_visits: 0, unique_visitors: 0, today_visits: 0 });
  }
});

/**
 * POST /api/public/visit
 * Records one anonymous session visit using a SHA-256 hash of a random client ID.
 */
router.post('/visit', async (req, res) => {
  try {
    const rawId = typeof req.body?.visitorId === 'string' && req.body.visitorId.trim().length >= 8
      ? req.body.visitorId.trim().slice(0, 128)
      : crypto.randomUUID();
    const visitorHash = crypto.createHash('sha256').update(rawId).digest('hex');

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc('record_site_visit', {
      p_visitor_hash: visitorHash,
    });
    if (error) throw error;

    return res.json(data || { total_visits: 0, unique_visitors: 0, today_visits: 0 });
  } catch (err) {
    console.error('[public/visit] error:', err.message);
    return res.status(503).json({ error: 'VISIT_TRACK_FAILED', message: 'Visitor counter unavailable.' });
  }
});

export default router;
