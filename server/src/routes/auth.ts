import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../db/schema.js';
import { signToken, requireAuth, AuthedRequest } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(2).max(24).regex(/^[a-zA-Z0-9_]+$/),
  display_name: z.string().min(1).max(40).optional(),
});

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: parsed.error.issues[0].message });
  const { email, password, username, display_name } = parsed.data;
  const exists = db.prepare('SELECT 1 FROM users WHERE email=? OR username=?').get(email, username);
  if (exists) return res.status(400).json({ success: false, error: 'Email or username already taken' });
  const hash = bcrypt.hashSync(password, 10);
  const r = db
    .prepare('INSERT INTO users (email, password_hash, username, display_name) VALUES (?, ?, ?, ?)')
    .run(email, hash, username, display_name || username);
  const id = Number(r.lastInsertRowid);
  const token = signToken({ id });
  const user = db.prepare('SELECT id, email, username, display_name, pulse_rating, streak_count FROM users WHERE id=?').get(id);
  res.json({ success: true, data: { token, user } });
});

const loginSchema = z.object({ email: z.string().email(), password: z.string() });
router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: 'Invalid input' });
  const { email, password } = parsed.data;
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email) as any;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }
  const token = signToken({ id: user.id });
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        display_name: user.display_name,
        pulse_rating: user.pulse_rating,
        streak_count: user.streak_count,
      },
    },
  });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db
    .prepare('SELECT id, email, username, display_name, pulse_rating, streak_count, last_active_date FROM users WHERE id=?')
    .get(req.user!.id);
  res.json({ success: true, data: user });
});

export default router;
