import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db/schema.js';

const SYSTEM_PROMPT = `You are the challenge engine for Pulse, a daily social challenge app. Generate exactly ONE challenge. It must be answerable in under 60 seconds, interesting enough to debate with friends, and have a single clearly defensible correct answer (or for estimation challenges, a target number users try to get closest to).

Challenge types:
- trivia: factual question with 4 multiple-choice options
- prediction: forecast a real-world outcome (sports, weather, markets) with 3-4 options
- estimation: "how many X are there in Y?" - users submit a number, closest wins
- ranking: order 4 items by some metric (size, date, popularity)
- creative: open-ended prompt where community votes (e.g. "best caption for this situation")

Return ONLY valid JSON, no markdown:
{
  "type": "trivia" | "prediction" | "estimation" | "ranking" | "creative",
  "question": "string",
  "options": ["string"] | null,
  "correct_answer": "string" | null,
  "category": "string",
  "difficulty": 1 | 2 | 3 | 4 | 5,
  "explanation": "string"
}`;

interface GeneratedChallenge {
  type: string;
  question: string;
  options: string[] | null;
  correct_answer: string | null;
  category: string;
  difficulty: number;
  explanation: string;
}

const FALLBACKS: GeneratedChallenge[] = [
  {
    type: 'trivia',
    question: 'Which is the only mammal capable of true sustained flight?',
    options: ['Flying squirrel', 'Bat', 'Sugar glider', 'Colugo'],
    correct_answer: 'Bat',
    category: 'biology',
    difficulty: 2,
    explanation: 'Bats are the only mammals with powered flight. Others only glide.',
  },
  {
    type: 'estimation',
    question: 'How many time zones does Russia officially have?',
    options: null,
    correct_answer: '11',
    category: 'geography',
    difficulty: 3,
    explanation: 'Russia spans 11 time zones, more than any other country.',
  },
  {
    type: 'trivia',
    question: 'Which language has the most native speakers worldwide?',
    options: ['English', 'Spanish', 'Mandarin Chinese', 'Hindi'],
    correct_answer: 'Mandarin Chinese',
    category: 'language',
    difficulty: 1,
    explanation: 'Mandarin has roughly 940M native speakers.',
  },
];

export async function generateChallenge(): Promise<GeneratedChallenge> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn('[ai] No ANTHROPIC_API_KEY set, using fallback challenge');
    return FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
  }

  const client = new Anthropic({ apiKey });
  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Generate a fresh challenge for ${new Date().toISOString().slice(0, 10)}. Pick a varied type and category - avoid repetition. Make it tight, debatable, and fun.`,
        },
      ],
    });
    const text = msg.content
      .filter((b) => b.type === 'text')
      .map((b: any) => b.text)
      .join('');
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleaned) as GeneratedChallenge;
    return parsed;
  } catch (e) {
    console.error('[ai] generation failed, using fallback:', e);
    return FALLBACKS[Math.floor(Math.random() * FALLBACKS.length)];
  }
}

export async function dispatchDailyChallenge(): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const existing = db
    .prepare("SELECT id FROM challenges WHERE date(scheduled_for) = date(?)")
    .get(new Date().toISOString()) as any;
  if (existing) {
    console.log('[ai] challenge already exists for today:', existing.id);
    return existing.id;
  }
  const c = await generateChallenge();
  const r = db
    .prepare(
      'INSERT INTO challenges (type, question, options, correct_answer, explanation, category, difficulty, scheduled_for) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      c.type,
      c.question,
      c.options ? JSON.stringify(c.options) : null,
      c.correct_answer,
      c.explanation,
      c.category,
      c.difficulty,
      new Date().toISOString()
    );
  console.log(`[ai] new challenge dispatched (id=${r.lastInsertRowid}) for ${today}`);
  return Number(r.lastInsertRowid);
}
