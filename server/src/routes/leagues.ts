import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/schema.js';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';

const router = Router();

function makeCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

router.post('/create', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({ name: z.string().min(1).max(40) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  let code = makeCode();
  for (let i = 0; i < 5; i++) {
    if (!db.prepare('SELECT 1 FROM leagues WHERE invite_code=?').get(code)) break;
    code = makeCode();
  }
  const r = db
    .prepare('INSERT INTO leagues (name, invite_code, created_by) VALUES (?, ?, ?)')
    .run(parsed.data.name, code, req.user!.id);
  const leagueId = Number(r.lastInsertRowid);
  db.prepare('INSERT INTO league_members (league_id, user_id) VALUES (?, ?)').run(leagueId, req.user!.id);
  res.json({ success: true, data: { id: leagueId, name: parsed.data.name, invite_code: code } });
});

router.post('/join', requireAuth, (req: AuthedRequest, res) => {
  const parsed = z.object({ invite_code: z.string() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  const league = db.prepare('SELECT * FROM leagues WHERE invite_code=?').get(parsed.data.invite_code.toUpperCase()) as any;
  if (!league) return res.status(404).json({ success: false, error: 'Invalid invite code' });
  const exists = db.prepare('SELECT 1 FROM league_members WHERE league_id=? AND user_id=?').get(league.id, req.user!.id);
  if (exists) return res.status(400).json({ success: false, error: 'Already a member' });
  db.prepare('INSERT INTO league_members (league_id, user_id) VALUES (?, ?)').run(league.id, req.user!.id);
  res.json({ success: true, data: { id: league.id, name: league.name, invite_code: league.invite_code } });
});

router.get('/mine', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT l.id, l.name, l.invite_code,
              (SELECT COUNT(*) FROM league_members WHERE league_id=l.id) as member_count
       FROM leagues l
       JOIN league_members lm ON lm.league_id=l.id
       WHERE lm.user_id=?`
    )
    .all(req.user!.id);
  res.json({ success: true, data: rows });
});

router.get('/:id/leaderboard', requireAuth, (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const isMember = db.prepare('SELECT 1 FROM league_members WHERE league_id=? AND user_id=?').get(id, req.user!.id);
  if (!isMember) return res.status(403).json({ success: false, error: 'Not a member' });
  const league = db.prepare('SELECT * FROM leagues WHERE id=?').get(id) as any;
  if (!league) return res.status(404).json({ success: false, error: 'Not found' });

  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.pulse_rating, u.streak_count,
              COALESCE((
                SELECT SUM(uc.score) FROM user_challenges uc
                JOIN challenges c ON c.id=uc.challenge_id
                WHERE uc.user_id=u.id AND c.scheduled_for >= date('now','-7 day')
              ), 0) as weekly_score
       FROM league_members lm
       JOIN users u ON u.id=lm.user_id
       WHERE lm.league_id=?
       ORDER BY u.pulse_rating DESC`
    )
    .all(id);

  res.json({ success: true, data: { league, members: rows } });
});

export default router;
