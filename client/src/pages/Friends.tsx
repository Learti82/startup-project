import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { friends } from '../lib/api';
import { Skeleton } from '../components/Skeleton';

export default function Friends() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ friends: any[]; pending: any[] }>({
    queryKey: ['friends'],
    queryFn: () => friends.list(),
  });
  const [username, setUsername] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function send() {
    if (!username.trim()) return;
    try {
      await friends.request(username.trim());
      setMsg({ type: 'ok', text: `Request sent to ${username}` });
      setUsername('');
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  }

  async function accept(id: number) {
    await friends.accept(id);
    qc.invalidateQueries({ queryKey: ['friends'] });
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-lg font-bold mb-2">Add a friend</h2>
        <div className="flex gap-2">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
            className="flex-1 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent"
          />
          <button onClick={send} className="bg-pulse-500 text-white px-4 py-2 rounded-lg font-semibold">Send</button>
        </div>
        {msg && <div className={`text-sm mt-2 ${msg.type === 'ok' ? 'text-green-500' : 'text-red-500'}`}>{msg.text}</div>}
      </div>

      {isLoading ? (
        <Skeleton className="h-32" />
      ) : (
        <>
          {data!.pending.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Pending requests</h3>
              <div className="space-y-2">
                {data!.pending.map((p: any) => (
                  <div key={p.friendship_id} className="flex justify-between items-center p-3 rounded-lg bg-zinc-100 dark:bg-zinc-900">
                    <span>{p.display_name} <span className="text-zinc-400 text-sm">@{p.username}</span></span>
                    <button onClick={() => accept(p.friendship_id)} className="text-pulse-500 text-sm font-semibold">Accept</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs uppercase tracking-wider text-zinc-500 mb-2">Your friends</h3>
            <div className="space-y-2">
              {data!.friends.length === 0 && <div className="text-zinc-400 text-sm">No friends yet — invite some.</div>}
              {data!.friends.map((f: any) => (
                <div key={f.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-100 dark:bg-zinc-900">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-pulse-500/30 flex items-center justify-center text-sm font-bold">
                      {(f.display_name || f.username)[0]?.toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium">{f.display_name}</div>
                      <div className="text-xs text-zinc-500">@{f.username}</div>
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className={f.streak_count >= 7 ? 'text-pulse-500' : ''}>🔥 {f.streak_count}</div>
                    <div className="font-mono text-xs">{f.pulse_rating}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
