import { Router } from 'express';
import { getSupabaseAdmin } from '../supabase.js';

const router = Router();

/**
 * GET /api/points
 * Public sanitized points tables for all 4 stages with provisional status,
 * matches progress, and lock states. No phone numbers, UIDs, or UTRs!
 */
router.get('/', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin();

    const [{ data: standings, error: sErr }, { data: matches, error: mErr }] = await Promise.all([
      supabase
        .from('public_standings')
        .select('*')
        .order('rank', { ascending: true }),
      supabase
        .from('public_matches')
        .select('*')
        .order('stage', { ascending: true })
        .order('match_number', { ascending: true }),
    ]);

    if (sErr) throw sErr;
    if (mErr) throw mErr;

    const stages = ['GROUP_A', 'GROUP_B', 'LCQ', 'GRAND_FINALS'];
    const result = {};

    for (const stage of stages) {
      const stageStandings = (standings || []).filter((r) => r.stage === stage);
      const stageMatches = (matches || []).filter((m) => m.stage === stage);
      const savedCount = stageMatches.filter((m) => m.is_saved).length;
      result[stage] = {
        stage,
        matches: stageMatches,
        savedMatchesCount: savedCount,
        isProvisional: savedCount < 3,
        isLocked: stageMatches.some((m) => m.is_locked),
        standings: stageStandings,
      };
    }

    return res.json(result);
  } catch (err) {
    console.error('[points] GET error:', err.message);
    return res.status(500).json({ error: 'POINTS_FAILED', message: 'Could not load points tables.' });
  }
});

export default router;
