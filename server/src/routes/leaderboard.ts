import { Router } from 'express';
import { db } from '../db/schema.js';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';

const router = Router();

router.get('/friends', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `WITH friend_ids AS (
         SELECT CASE WHEN requester_id=? THEN receiver_id ELSE requester_id END as fid
         FROM friendships WHERE status='accepted' AND (requester_id=? OR receiver_id=?)
         UNION SELECT ?
       )
       SELECT id, username, display_name, pulse_rating, streak_count
       FROM users WHERE id IN (SELECT fid FROM friend_ids)
       ORDER BY pulse_rating DESC`
    )
    .all(req.user!.id, req.user!.id, req.user!.id, req.user!.id);
  res.json({ success: true, data: rows });
});

export default router;
