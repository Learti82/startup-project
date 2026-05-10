import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { challenge } from '../lib/api';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../store/auth';

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = Date.now();
    const dur = 1000;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / dur);
      setV(Math.floor(t * to));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span>{v}</span>;
}

export default function Reveal() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery<any>({ queryKey: ['reveal'], queryFn: () => challenge.reveal() });
  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="p-6"><Skeleton className="h-64" /></div>;
  if (!data || data.status !== 'ready') {
    return (
      <div className="p-6 text-center mt-12">
        <div className="text-5xl mb-2">🌅</div>
        <p className="text-zinc-500">No reveal available yet.</p>
      </div>
    );
  }

  const { challenge: ch, results, your_result } = data;
  const date = new Date(ch.scheduled_for).toISOString().slice(0, 10);

  const grid = results
    .map((r: any) => (r.is_correct === 1 ? '🟩' : r.is_correct === 0 ? '🟥' : r.score != null ? '🟨' : '⬜'))
    .join('');
  const card = `⚡ Pulse — ${date}\n${user?.username}: ${your_result?.score ?? 0}/100 · Streak: ${user?.streak_count ?? 0} days\n${grid}\nPulse Rating: ${user?.pulse_rating ?? 0}\nPlay at pulse.app`;

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <div className="text-xs uppercase text-zinc-400">{ch.category} · {ch.type}</div>
        <h2 className="text-lg font-semibold mt-1">{ch.question}</h2>
        {ch.correct_answer && (
          <div className="mt-3 inline-block px-3 py-1 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-sm font-mono">
            {ch.correct_answer}
          </div>
        )}
        {ch.explanation && <p className="text-sm text-zinc-500 mt-2">{ch.explanation}</p>}
      </div>

      {your_result && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center p-6 rounded-2xl bg-pulse-500/10"
        >
          <div className="text-xs uppercase text-zinc-500">Your score</div>
          <div className="text-5xl font-bold tabular-nums text-pulse-500 mt-1">
            <CountUp to={your_result.score} />
          </div>
          <div className="text-xs text-zinc-500 mt-1">in {your_result.time_taken_seconds}s</div>
        </motion.div>
      )}

      <div>
        <h3 className="text-sm font-semibold mb-2 text-zinc-500 uppercase tracking-wider">Friend Circle</h3>
        <div className="space-y-2">
          {results.map((r: any, i: number) => (
            <div
              key={r.id}
              className={`flex items-center justify-between p-3 rounded-lg ${
                r.id === user?.id ? 'bg-pulse-500/10' : 'bg-zinc-100 dark:bg-zinc-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-zinc-400 text-sm w-5">{i + 1}</span>
                <div className="w-8 h-8 rounded-full bg-pulse-500/30 flex items-center justify-center text-sm font-bold">
                  {(r.display_name || r.username)[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="font-medium">{r.display_name || r.username}</div>
                  <div className="text-xs text-zinc-500">
                    {r.score != null ? `${r.time_taken_seconds}s` : 'didn\'t answer'}
                  </div>
                </div>
              </div>
              <div className="text-lg font-bold tabular-nums">
                {r.score != null ? r.score : '—'}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-2">
        <pre className="text-xs whitespace-pre-wrap font-mono text-zinc-700 dark:text-zinc-300">{card}</pre>
        <button
          onClick={() => {
            navigator.clipboard.writeText(card);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="w-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black py-2 rounded-lg text-sm font-semibold"
        >
          {copied ? 'Copied ✓' : 'Copy share card'}
        </button>
      </div>
    </div>
  );
}
