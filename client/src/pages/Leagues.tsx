import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { leagues } from '../lib/api';
import { Skeleton } from '../components/Skeleton';

export default function Leagues() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<any[]>({ queryKey: ['leagues'], queryFn: () => leagues.mine() });
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [err, setErr] = useState('');

  const lbQuery = useQuery<any>({
    queryKey: ['league-lb', selected],
    queryFn: () => leagues.leaderboard(selected!),
    enabled: selected != null,
  });

  async function create() {
    if (!name.trim()) return;
    try {
      await leagues.create(name);
      setName('');
      qc.invalidateQueries({ queryKey: ['leagues'] });
    } catch (e: any) { setErr(e.message); }
  }
  async function join() {
    if (!code.trim()) return;
    try {
      await leagues.join(code.toUpperCase());
      setCode('');
      qc.invalidateQueries({ queryKey: ['leagues'] });
    } catch (e: any) { setErr(e.message); }
  }

  if (isLoading) return <div className="p-6"><Skeleton className="h-40" /></div>;

  if (selected != null) {
    return (
      <div className="p-6 space-y-4">
        <button onClick={() => setSelected(null)} className="text-sm text-pulse-500">← Back</button>
        {lbQuery.isLoading ? <Skeleton className="h-40" /> : lbQuery.data && (
          <>
            <div>
              <h2 className="text-lg font-bold">{lbQuery.data.league.name}</h2>
              <div className="text-xs text-zinc-500">Code: <span className="font-mono">{lbQuery.data.league.invite_code}</span></div>
            </div>
            <div className="space-y-2">
              {lbQuery.data.members.map((m: any, i: number) => (
                <div key={m.id} className="flex justify-between items-center p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-zinc-400 w-5">{i + 1}</span>
                    <div>
                      <div className="font-medium">{m.display_name}</div>
                      <div className="text-xs text-zinc-500">@{m.username} · this week: {m.weekly_score}</div>
                    </div>
                  </div>
                  <div className="font-mono font-semibold">{m.pulse_rating}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="space-y-3">
        <h2 className="text-lg font-bold">Create league</h2>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="League name"
            className="flex-1 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent" />
          <button onClick={create} className="bg-pulse-500 text-white px-4 py-2 rounded-lg font-semibold">Create</button>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-bold">Join league</h2>
        <div className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Invite code"
            className="flex-1 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent uppercase font-mono" />
          <button onClick={join} className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black px-4 py-2 rounded-lg font-semibold">Join</button>
        </div>
        {err && <div className="text-red-500 text-sm">{err}</div>}
      </div>

      <div>
        <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Your leagues</h3>
        <div className="space-y-2">
          {(data || []).length === 0 && <div className="text-zinc-400 text-sm">No leagues yet.</div>}
          {(data || []).map((l: any) => (
            <button key={l.id} onClick={() => setSelected(l.id)} className="w-full text-left p-3 bg-zinc-100 dark:bg-zinc-900 rounded-lg flex justify-between items-center">
              <div>
                <div className="font-medium">{l.name}</div>
                <div className="text-xs text-zinc-500">{l.member_count} members · code <span className="font-mono">{l.invite_code}</span></div>
              </div>
              <span className="text-zinc-400">›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
