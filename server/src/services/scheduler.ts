import cron from 'node-cron';
import { dispatchDailyChallenge } from './ai.js';

export function startScheduler() {
  const hour = Number(process.env.DAILY_CHALLENGE_HOUR || 8);
  const expr = `0 ${hour} * * *`;
  cron.schedule(expr, async () => {
    try {
      await dispatchDailyChallenge();
    } catch (e) {
      console.error('[scheduler] dispatch failed:', e);
    }
  });
  console.log(`[scheduler] daily challenge cron registered: ${expr} UTC`);
}
