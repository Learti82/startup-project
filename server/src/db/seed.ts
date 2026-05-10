import bcrypt from 'bcryptjs';
import { db } from './schema.js';

export function seedIfEmpty() {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount > 0) return;

  console.log('[seed] Populating dev seed data...');
  const hash = bcrypt.hashSync('password123', 10);
  const insertUser = db.prepare(
    'INSERT INTO users (email, password_hash, username, display_name, pulse_rating, streak_count, last_active_date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const users = [
    ['ada@pulse.app', 'ada', 'Ada Lovelace', 1240, 12],
    ['grace@pulse.app', 'grace', 'Grace Hopper', 1180, 5],
    ['alan@pulse.app', 'alan', 'Alan Turing', 1100, 30],
    ['linus@pulse.app', 'linus', 'Linus Torvalds', 1050, 2],
    ['margaret@pulse.app', 'margaret', 'Margaret Hamilton', 1320, 45],
  ];
  const userIds: number[] = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const [email, username, display, rating, streak] of users) {
    const r = insertUser.run(email, hash, username, display, rating, streak, today);
    userIds.push(Number(r.lastInsertRowid));
  }

  const insertChallenge = db.prepare(
    'INSERT INTO challenges (type, question, options, correct_answer, explanation, category, difficulty, scheduled_for) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const sampleChallenges = [
    ['trivia', 'Which planet has the most moons?', ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], 'Saturn', 'Saturn has 146 confirmed moons as of 2023.', 'space', 2],
    ['trivia', 'In what year was the first iPhone released?', ['2005', '2006', '2007', '2008'], '2007', 'Steve Jobs unveiled it in January 2007.', 'tech', 1],
    ['estimation', 'How many keys are on a standard piano?', null, '88', 'A standard piano has 88 keys: 52 white and 36 black.', 'music', 2],
    ['trivia', 'What is the smallest country in the world by area?', ['Monaco', 'Vatican City', 'San Marino', 'Liechtenstein'], 'Vatican City', 'Vatican City covers just 0.49 km².', 'geography', 1],
    ['trivia', 'Which element has the chemical symbol "Au"?', ['Silver', 'Gold', 'Aluminum', 'Argon'], 'Gold', 'Au comes from the Latin "aurum".', 'science', 1],
    ['estimation', 'How many bones are in the adult human body?', null, '206', 'Adults have 206 bones; babies are born with about 270.', 'biology', 3],
    ['trivia', 'Who painted the Mona Lisa?', ['Michelangelo', 'Raphael', 'Leonardo da Vinci', 'Donatello'], 'Leonardo da Vinci', 'Painted between 1503 and 1519.', 'art', 1],
    ['trivia', 'What is the longest river in the world?', ['Amazon', 'Nile', 'Yangtze', 'Mississippi'], 'Nile', 'The Nile is approximately 6,650 km long.', 'geography', 2],
    ['trivia', 'Which programming language was created by Guido van Rossum?', ['Ruby', 'Python', 'Perl', 'Java'], 'Python', 'Released in 1991.', 'tech', 1],
    ['trivia', 'What does CPU stand for?', ['Central Processing Unit', 'Computer Personal Unit', 'Central Process Utility', 'Core Processor Unit'], 'Central Processing Unit', 'The brain of the computer.', 'tech', 1],
  ];

  const challengeIds: number[] = [];
  for (let i = 0; i < sampleChallenges.length; i++) {
    const [type, q, opts, ans, exp, cat, diff] = sampleChallenges[i] as any;
    const date = new Date();
    date.setDate(date.getDate() - (sampleChallenges.length - i));
    const r = insertChallenge.run(
      type,
      q,
      opts ? JSON.stringify(opts) : null,
      ans,
      exp,
      cat,
      diff,
      date.toISOString()
    );
    challengeIds.push(Number(r.lastInsertRowid));
  }

  const insertUC = db.prepare(
    'INSERT INTO user_challenges (user_id, challenge_id, answer, time_taken_seconds, score, is_correct, revealed) VALUES (?, ?, ?, ?, ?, ?, 1)'
  );
  for (const uid of userIds) {
    for (const cid of challengeIds) {
      const ch: any = db.prepare('SELECT * FROM challenges WHERE id=?').get(cid);
      const correct = Math.random() > 0.3;
      const time = Math.floor(Math.random() * 170) + 5;
      const score = correct ? 100 + (time < 30 ? 20 : time < 90 ? 10 : 0) : Math.floor(Math.random() * 40);
      insertUC.run(uid, cid, correct ? ch.correct_answer || 'guess' : 'wrong', time, score, correct ? 1 : 0);
    }
  }

  db.prepare('INSERT INTO friendships (requester_id, receiver_id, status) VALUES (?, ?, ?)').run(userIds[0], userIds[1], 'accepted');
  db.prepare('INSERT INTO friendships (requester_id, receiver_id, status) VALUES (?, ?, ?)').run(userIds[0], userIds[2], 'accepted');

  const code = 'PULSE1';
  const lr = db.prepare('INSERT INTO leagues (name, invite_code, created_by) VALUES (?, ?, ?)').run('Founders', code, userIds[0]);
  const leagueId = Number(lr.lastInsertRowid);
  for (const uid of userIds) {
    db.prepare('INSERT INTO league_members (league_id, user_id) VALUES (?, ?)').run(leagueId, uid);
  }

  console.log(`[seed] Created ${userIds.length} users, ${challengeIds.length} challenges, 1 league (code: ${code})`);
}
