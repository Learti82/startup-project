import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { challenge } from '../lib/api';
import CountdownRing from '../components/CountdownRing';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../store/auth';

export default function Home() {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const user = useAuth((s) => s.user);
  const { data, isLoading, refetch } = useQuery<any>({ queryKey: ['today'], queryFn: () => challenge.today() });

  const [remaining, setRemaining] = useState<number>(0);
  const [windowSeconds, setWindowSeconds] = useState<number>(180);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [resultBanner, setResultBanner] = useState<string | null>(null);

  useEffect(() => {
    if (data?.status === 'open') {
      setRemaining(data.seconds_remaining);
      setWindowSeconds(data.window_seconds);
      setStartedAt(Date.now());
    }
  }, [data]);

  useEffect(() => {
    if (data?.status !== 'open') return;
    const t = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(t);
          refetch();
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [data, refetch]);

  async function submit() {
    if (!answer.trim() || submitting) return;
    setSubmitting(true);
    setErr('');
    try {
      const elapsed = Math.floor(((Date.now() - (startedAt ?? Date.now())) / 1000));
      const ttime = Math.min(windowSeconds, Math.max(0, elapsed));
      const r: any = await challenge.answer(data.challenge.id, answer, ttime);
      setResultBanner(`Submitted! Score will reveal tomorrow. (preview: ${r.score})`);
      if (user) {
        setUser({ ...user, pulse_rating: r.new_rating, streak_count: r.new_streak });
      }
      qc.invalidateQueries({ queryKey: ['today'] });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40" />
        <Skeleton className="h-12" />
      </div>
    );
  }

  if (!data || data.status === 'waiting') {
    return (
      <div className="p-6 flex flex-col items-center gap-4 mt-12">
        <div className="text-6xl">⏳</div>
        <h2 className="text-xl font-semibold">No challenge yet today</h2>
        <p className="text-zinc-500 text-center text-sm">
          Drop in tomorrow morning, or trigger one now (dev mode).
        </p>
        <button
          onClick={async () => { await challenge.trigger(); refetch(); }}
          className="bg-pulse-500 text-white px-4 py-2 rounded-lg text-sm"
        >
          Trigger Today's Challenge
        </button>
      </div>
    );
  }

  if (data.status === 'answered') {
    return (
      <div className="p-6 flex flex-col items-center gap-4 mt-12">
        <div className="text-6xl">✅</div>
        <h2 className="text-xl font-semibold">You're locked in</h2>
        <p className="text-zinc-500 text-center">Results reveal tomorrow morning.</p>
        <div className="text-sm text-zinc-400">Your answer: <span className="font-mono">{data.your_answer}</span></div>
      </div>
    );
  }

  const ch = data.challenge;
  return (
    <div className="p-6 flex flex-col items-center gap-6">
      <CountdownRing remaining={remaining} total={windowSeconds} />
      <div className="text-center">
        <div className="text-xs uppercase tracking-wider text-zinc-400">{ch.category} · {ch.type}</div>
        <h2 className="text-xl font-semibold mt-2">{ch.question}</h2>
      </div>

      {ch.options ? (
        <div className="grid grid-cols-1 gap-2 w-full">
          {ch.options.map((opt: string) => (
            <button
              key={opt}
              onClick={() => setAnswer(opt)}
              className={`py-3 px-4 rounded-lg border text-left ${
                answer === opt
                  ? 'border-pulse-500 bg-pulse-500/10'
                  : 'border-zinc-300 dark:border-zinc-700'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      ) : ch.type === 'estimation' ? (
        <input
          type="number"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Your estimate"
          className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-2xl text-center font-mono"
        />
      ) : (
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Your answer"
          rows={3}
          className="w-full px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent"
        />
      )}

      {err && <div className="text-red-500 text-sm">{err}</div>}
      {resultBanner && <div className="text-pulse-500 text-sm font-medium">{resultBanner}</div>}

      <button
        onClick={submit}
        disabled={!answer.trim() || submitting || remaining === 0}
        className="w-full bg-pulse-500 text-white py-4 rounded-lg font-bold text-lg disabled:opacity-50"
      >
        {submitting ? 'Locking in...' : 'Lock in answer'}
      </button>
    </div>
  );
}
