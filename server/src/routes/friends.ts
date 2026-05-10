import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/schema.js';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';

const router = Router();

router.post('/request', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({ username: z.string() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  const target = db.prepare('SELECT id FROM users WHERE username=?').get(parsed.data.username) as any;
  if (!target) return res.status(404).json({ success: false, error: 'User not found' });
  if (target.id === req.user!.id) return res.status(400).json({ success: false, error: "Can't friend yourself" });

  const existing = db
    .prepare(
      'SELECT * FROM friendships WHERE (requester_id=? AND receiver_id=?) OR (requester_id=? AND receiver_id=?)'
    )
    .get(req.user!.id, target.id, target.id, req.user!.id);
  if (existing) return res.status(400).json({ success: false, error: 'Friendship already exists' });

  db.prepare('INSERT INTO friendships (requester_id, receiver_id, status) VALUES (?, ?, ?)').run(
    req.user!.id,
    target.id,
    'pending'
  );
  res.json({ success: true });
});

router.post('/accept', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({ friendship_id: z.number() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  const f = db.prepare('SELECT * FROM friendships WHERE id=?').get(parsed.data.friendship_id) as any;
  if (!f || f.receiver_id !== req.user!.id) return res.status(404).json({ success: false, error: 'Not found' });
  db.prepare("UPDATE friendships SET status='accepted' WHERE id=?").run(f.id);
  res.json({ success: true });
});

router.get('/list', requireAuth, (req: AuthedRequest, res) => {
  const friends = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.streak_count, u.pulse_rating
       FROM friendships f
       JOIN users u ON u.id = CASE WHEN f.requester_id=? THEN f.receiver_id ELSE f.requester_id END
       WHERE f.status='accepted' AND (f.requester_id=? OR f.receiver_id=?)`
    )
    .all(req.user!.id, req.user!.id, req.user!.id);

  const pending = db
    .prepare(
      `SELECT f.id as friendship_id, u.username, u.display_name
       FROM friendships f JOIN users u ON u.id=f.requester_id
       WHERE f.status='pending' AND f.receiver_id=?`
    )
    .all(req.user!.id);

  res.json({ success: true, data: { friends, pending } });
});

export default router;
