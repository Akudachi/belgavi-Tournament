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

export default router;
