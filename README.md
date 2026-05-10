# Pulse ⚡

The daily social challenge app. One AI-personalized micro-challenge per day, a 3-minute window to answer, and a friend-circle reveal the next morning.

## Quick start

```bash
# from repo root
npm run install:all
cp .env.example .env
# edit .env to add your ANTHROPIC_API_KEY (optional — falls back to canned challenges)

npm run dev
```

Server runs on `http://localhost:3001`, client on `http://localhost:5173` (with API proxy).

## Environment variables

Edit `.env` (server reads via dotenv):

```env
PORT=3001
JWT_SECRET=change_me_in_production
ANTHROPIC_API_KEY=your_key_here
DATABASE_PATH=./pulse.db
CHALLENGE_WINDOW_MINUTES=3
DAILY_CHALLENGE_HOUR=8
```

## Manually trigger a challenge

```bash
curl -X POST http://localhost:3001/api/challenge/trigger
```

This generates a new challenge via Claude (or a built-in fallback if no key is set) and makes it available via `/api/challenge/today`.

## Seed users

On first run the server populates the SQLite DB with 5 users, 10 historical challenges, random scores, friendships, and a league named **Founders** (invite code `PULSE1`).

All seed users use password `password123`. Log in as:

| Email | Username |
| --- | --- |
| ada@pulse.app | ada |
| grace@pulse.app | grace |
| alan@pulse.app | alan |
| linus@pulse.app | linus |
| margaret@pulse.app | margaret |

## Architecture

```
+---------------------+         +-----------------------------+
|  React + Vite       |  HTTP   |  Express + TypeScript       |
|  TanStack Query     |<------->|  /api/auth                  |
|  Zustand auth store |  JWT    |  /api/challenge             |
|  Tailwind, Framer   |         |  /api/friends               |
+---------------------+         |  /api/leagues               |
                                |  /api/leaderboard           |
                                +--------+--------+-----------+
                                         |        |
                                         v        v
                                  +-----------+ +--------------------+
                                  | SQLite    | | Anthropic Claude   |
                                  | (better-  | | (claude-sonnet-4-  |
                                  |  sqlite3) | |  20250514)         |
                                  +-----------+ +--------------------+
                                         ^
                                         |
                                  +------+----------+
                                  | node-cron daily |
                                  | challenge dispatch|
                                  +-----------------+
```

## Project layout

```
pulse/
├── client/                  React + Vite frontend
│   └── src/{pages,components,hooks,store,lib}
├── server/                  Express backend
│   └── src/{routes,services,db,middleware}
└── package.json             Root: concurrently runs both
```

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/challenge/today`, `POST /api/challenge/answer`, `GET /api/challenge/reveal`, `GET /api/challenge/history`, `POST /api/challenge/trigger`
- `POST /api/friends/request`, `POST /api/friends/accept`, `GET /api/friends/list`
- `POST /api/leagues/create`, `POST /api/leagues/join`, `GET /api/leagues/mine`, `GET /api/leagues/:id/leaderboard`
- `GET /api/leaderboard/friends`

All responses follow `{ success: boolean, data?, error? }`.

## Scoring

- Trivia / prediction: 100 if correct, 0 if not
- Estimation: `max(0, 100 - |guess - target| / target * 100)`
- Ranking: `100 - (inversions × 20)`, min 0
- Creative: 60 base for everyone
- Speed bonus: +20 if <30s correct, +10 if <90s correct
- Streak multiplier: 1.1× at 7+, 1.2× at 30+, 1.5× at 100+
- Pulse rating delta: `(score - 50) × 2`
