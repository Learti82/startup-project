export interface ScoreInput {
  type: string;
  correct_answer: string | null;
  user_answer: string;
  time_taken_seconds: number;
  streak_count: number;
}

export interface ScoreResult {
  score: number;
  is_correct: boolean | null;
  rating_delta: number;
}

export function computeScore(input: ScoreInput): ScoreResult {
  const { type, correct_answer, user_answer, time_taken_seconds, streak_count } = input;
  let base = 0;
  let isCorrect: boolean | null = null;

  if (type === 'estimation' && correct_answer) {
    const target = parseFloat(correct_answer);
    const guess = parseFloat(user_answer);
    if (!isFinite(target) || !isFinite(guess) || target === 0) {
      base = 0;
    } else {
      base = Math.max(0, 100 - (Math.abs(guess - target) / Math.abs(target)) * 100);
    }
    isCorrect = base >= 90;
  } else if (type === 'ranking' && correct_answer) {
    const correctOrder = JSON.parse(correct_answer) as string[];
    let userOrder: string[] = [];
    try {
      userOrder = JSON.parse(user_answer);
    } catch {
      userOrder = user_answer.split(',').map((s) => s.trim());
    }
    let inversions = 0;
    for (let i = 0; i < userOrder.length; i++) {
      for (let j = i + 1; j < userOrder.length; j++) {
        const a = correctOrder.indexOf(userOrder[i]);
        const b = correctOrder.indexOf(userOrder[j]);
        if (a > b) inversions++;
      }
    }
    base = Math.max(0, 100 - inversions * 20);
    isCorrect = inversions === 0;
  } else if (type === 'creative') {
    base = 60;
    isCorrect = null;
  } else if (correct_answer) {
    isCorrect = user_answer.trim().toLowerCase() === correct_answer.trim().toLowerCase();
    base = isCorrect ? 100 : 0;
  } else {
    base = 60;
  }

  if (isCorrect) {
    if (time_taken_seconds < 30) base += 20;
    else if (time_taken_seconds < 90) base += 10;
  }

  let multiplier = 1;
  if (streak_count >= 100) multiplier = 1.5;
  else if (streak_count >= 30) multiplier = 1.2;
  else if (streak_count >= 7) multiplier = 1.1;

  const score = Math.round(base * multiplier);
  const rating_delta = Math.round((Math.min(score, 120) - 50) * 2);
  return { score, is_correct: isCorrect, rating_delta };
}
