import { useQuery } from '@tanstack/react-query';
import { challenge } from '../lib/api';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../store/auth';

export default function Profile() {
  const user = useAuth((s) => s.user);
  const { data, isLoading } = useQuery<any[]>({ queryKey: ['history'], queryFn: () => challenge.history() });

  if (!user) return null;

  const answered = (data || []).filter((c) => c.score != null);
  const correct = answered.filter((c) => c.is_correct === 1).length;
  const accuracy = answered.length ? Math.round((correct / answered.length) * 100) : 0;
  const avgScore = answered.length ? Math.round(answered.reduce((s, c) => s + c.score, 0) / answered.length) : 0;

  const ratingPct = Math.min(100, Math.max(0, ((user.pulse_rating - 800) / 800) * 100));

  return (
    <div className="p-6 space-y-6">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-pulse-500/30 flex items-center justify-center text-3xl font-bold">
          {user.display_name[0]?.toUpperCase()}
        </div>
        <h2 className="text-xl font-bold mt-2">{user.display_name}</h2>
        <p className="text-zinc-500 text-sm">@{user.username}</p>
      </div>

      <div className="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-xl">
        <div className="flex justify-between text-xs text-zinc-500 mb-1">
          <span>Pulse Rating</span>
          <span className="font-mono font-semibold text-pulse-500">{user.pulse_rating}</span>
        </div>
        <div className="h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-pulse-500 transition-all duration-500" style={{ width: `${ratingPct}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
          <div className="text-xs text-zinc-500">Streak</div>
          <div className={`text-xl font-bold ${user.streak_count >= 7 ? 'text-pulse-500' : ''}`}>🔥 {user.streak_count}</div>
        </div>
        <div className="p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
          <div className="text-xs text-zinc-500">Accuracy</div>
          <div className="text-xl font-bold">{accuracy}%</div>
        </div>
        <div className="p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
          <div className="text-xs text-zinc-500">Avg score</div>
          <div className="text-xl font-bold">{avgScore}</div>
        </div>
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Last 30 days</h3>
        {isLoading ? (
          <Skeleton className="h-20" />
        ) : (
          <div className="grid grid-cols-10 gap-1.5">
            {(data || []).slice(0, 30).reverse().map((c) => (
              <div
                key={c.id}
                title={c.question}
                className={`aspect-square rounded ${
                  c.is_correct === 1 ? 'bg-green-500' : c.is_correct === 0 ? 'bg-red-500' : c.score != null ? 'bg-yellow-500' : 'bg-zinc-200 dark:bg-zinc-800'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
