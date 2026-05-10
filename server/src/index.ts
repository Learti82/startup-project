import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initSchema } from './db/schema.js';
import { seedIfEmpty } from './db/seed.js';
import { startScheduler } from './services/scheduler.js';
import authRoutes from './routes/auth.js';
import challengeRoutes from './routes/challenge.js';
import friendsRoutes from './routes/friends.js';
import leaguesRoutes from './routes/leagues.js';
import leaderboardRoutes from './routes/leaderboard.js';

initSchema();
seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ success: true, data: { ok: true } }));
app.use('/api/auth', authRoutes);
app.use('/api/challenge', challengeRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/leagues', leaguesRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ success: false, error: err?.message || 'Server error' });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`[server] Pulse server listening on :${port}`);
  startScheduler();
});
