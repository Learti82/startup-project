import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../lib/api';
import { useAuth } from '../store/auth';

export default function Register() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuth((s) => s.setAuth);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const r = await auth.register(email, password, username);
      setAuth(r.token, r.user);
      nav('/');
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 flex flex-col gap-6 min-h-[80vh] justify-center">
      <div className="text-center">
        <div className="text-5xl mb-2">⚡</div>
        <h1 className="text-2xl font-bold">Join Pulse</h1>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email"
          className="px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent" />
        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username"
          className="px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6)" type="password"
          className="px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent" />
        {err && <div className="text-red-500 text-sm">{err}</div>}
        <button type="submit" disabled={loading} className="bg-pulse-500 text-white py-3 rounded-lg font-semibold disabled:opacity-50">
          {loading ? '...' : 'Sign up'}
        </button>
      </form>
      <p className="text-center text-sm text-zinc-500">
        Have an account? <Link to="/login" className="text-pulse-500 font-medium">Log in</Link>
      </p>
    </div>
  );
}
