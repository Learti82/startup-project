import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/schema.js';
import { requireAuth, AuthedRequest } from '../middleware/auth.js';
import { dispatchDailyChallenge } from '../services/ai.js';
import { computeScore } from '../services/scoring.js';

const router = Router();
const WINDOW_MINUTES = Number(process.env.CHALLENGE_WINDOW_MINUTES || 3);

function todaysChallenge(): any | null {
  return db
    .prepare(
      "SELECT * FROM challenges WHERE date(scheduled_for) = date('now') ORDER BY scheduled_for DESC LIMIT 1"
    )
    .get();
}

function yesterdaysChallenge(): any | null {
  return db
    .prepare(
      "SELECT * FROM challenges WHERE date(scheduled_for) = date('now','-1 day') ORDER BY scheduled_for DESC LIMIT 1"
    )
    .get();
}

router.get('/today', requireAuth, (req: AuthedRequest, res) => {
  const ch = todaysChallenge();
  if (!ch) return res.json({ success: true, data: { status: 'waiting' } });

  const existing = db
    .prepare('SELECT * FROM user_challenges WHERE user_id=? AND challenge_id=?')
    .get(req.user!.id, ch.id) as any;
  if (existing) {
    return res.json({
      success: true,
      data: {
        status: 'answered',
        challenge: { id: ch.id, type: ch.type, question: ch.question },
        your_answer: existing.answer,
        score: existing.score,
        revealed: !!existing.revealed,
      },
    });
  }

  const scheduledMs = new Date(ch.scheduled_for).getTime();
  const closesAt = scheduledMs + WINDOW_MINUTES * 60 * 1000;
  const now = Date.now();
  const remaining = Math.max(0, Math.floor((closesAt - now) / 1000));

  return res.json({
    success: true,
    data: {
      status: 'open',
      challenge: {
        id: ch.id,
        type: ch.type,
        question: ch.question,
        options: ch.options ? JSON.parse(ch.options) : null,
        category: ch.category,
        difficulty: ch.difficulty,
      },
      seconds_remaining: remaining,
      window_seconds: WINDOW_MINUTES * 60,
    },
  });
});

const answerSchema = z.object({
  challenge_id: z.number(),
  answer: z.string().min(1),
  time_taken_seconds: z.number().min(0).max(WINDOW_MINUTES * 60 + 5),
});

router.post('/answer', requireAuth, (req: AuthedRequest, res) => {
  const parsed = answerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  const { challenge_id, answer, time_taken_seconds } = parsed.data;

  const ch = db.prepare('SELECT * FROM challenges WHERE id=?').get(challenge_id) as any;
  if (!ch) return res.status(404).json({ success: false, error: 'Challenge not found' });

  const scheduledMs = new Date(ch.scheduled_for).getTime();
  if (Date.now() > scheduledMs + WINDOW_MINUTES * 60 * 1000 + 5000) {
    return res.status(400).json({ success: false, error: 'The window has closed' });
  }

  const dup = db.prepare('SELECT 1 FROM user_challenges WHERE user_id=? AND challenge_id=?').get(req.user!.id, challenge_id);
  if (dup) return res.status(400).json({ success: false, error: "You've already answered today's challenge" });

  const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user!.id) as any;
  const result = computeScore({
    type: ch.type,
    correct_answer: ch.correct_answer,
    user_answer: answer,
    time_taken_seconds,
    streak_count: user.streak_count,
  });

  db.prepare(
    'INSERT INTO user_challenges (user_id, challenge_id, answer, time_taken_seconds, score, is_correct) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(
    req.user!.id,
    challenge_id,
    answer,
    time_taken_seconds,
    result.score,
    result.is_correct === null ? null : result.is_correct ? 1 : 0
  );

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let newStreak = user.streak_count;
  if (user.last_active_date === yesterday) newStreak = user.streak_count + 1;
  else if (user.last_active_date !== today) newStreak = 1;

  const newRating = Math.max(0, user.pulse_rating + result.rating_delta);
  db.prepare('UPDATE users SET pulse_rating=?, streak_count=?, last_active_date=? WHERE id=?').run(
    newRating,
    newStreak,
    today,
    user.id
  );

  res.json({
    success: true,
    data: {
      score: result.score,
      is_correct: result.is_correct,
      rating_delta: result.rating_delta,
      new_rating: newRating,
      new_streak: newStreak,
    },
  });
});

router.get('/reveal', requireAuth, (req: AuthedRequest, res) => {
  const ch = yesterdaysChallenge() || todaysChallenge();
  if (!ch) return res.json({ success: true, data: { status: 'no_challenge' } });

  const me = db
    .prepare('SELECT * FROM user_challenges WHERE user_id=? AND challenge_id=?')
    .get(req.user!.id, ch.id) as any;

  const friendIds = db
    .prepare(
      `SELECT CASE WHEN requester_id=? THEN receiver_id ELSE requester_id END as fid
       FROM friendships WHERE status='accepted' AND (requester_id=? OR receiver_id=?)`
    )
    .all(req.user!.id, req.user!.id, req.user!.id) as { fid: number }[];

  const ids = [req.user!.id, ...friendIds.map((f) => f.fid)];
  const placeholders = ids.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.pulse_rating, u.streak_count,
              uc.score, uc.answer, uc.time_taken_seconds, uc.is_correct
       FROM users u
       LEFT JOIN user_challenges uc ON uc.user_id=u.id AND uc.challenge_id=?
       WHERE u.id IN (${placeholders})
       ORDER BY uc.score IS NULL, uc.score DESC`
    )
    .all(ch.id, ...ids);

  if (me) {
    db.prepare('UPDATE user_challenges SET revealed=1 WHERE id=?').run(me.id);
  }

  res.json({
    success: true,
    data: {
      status: 'ready',
      challenge: {
        id: ch.id,
        type: ch.type,
        question: ch.question,
        options: ch.options ? JSON.parse(ch.options) : null,
        correct_answer: ch.correct_answer,
        explanation: ch.explanation,
        category: ch.category,
        scheduled_for: ch.scheduled_for,
      },
      results: rows,
      your_result: me || null,
    },
  });
});

router.post('/trigger', async (_req, res) => {
  try {
    const id = await dispatchDailyChallenge();
    res.json({ success: true, data: { challenge_id: id } });
  } catch (e: any) {
    res.status(500).json({ success: false, error: e.message });
  }
});

router.get('/history', requireAuth, (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.scheduled_for, c.question, c.type, uc.score, uc.is_correct
       FROM challenges c
       LEFT JOIN user_challenges uc ON uc.challenge_id=c.id AND uc.user_id=?
       WHERE c.scheduled_for >= date('now','-30 day')
       ORDER BY c.scheduled_for DESC`
    )
    .all(req.user!.id);
  res.json({ success: true, data: rows });
});

export default router;
