import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../lib/api';
import { useAuth } from '../store/auth';

export default function Login() {
  const [email, setEmail] = useState('ada@pulse.app');
  const [password, setPassword] = useState('password123');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuth((s) => s.setAuth);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const r = await auth.login(email, password);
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
        <h1 className="text-2xl font-bold">Welcome back to Pulse</h1>
        <p className="text-zinc-500 text-sm">One challenge a day. Three minutes. No mercy.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="px-4 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent"
        />
        {err && <div className="text-red-500 text-sm">{err}</div>}
        <button
          type="submit"
          disabled={loading}
          className="bg-pulse-500 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
        >
          {loading ? '...' : 'Log in'}
        </button>
      </form>
      <p className="text-center text-sm text-zinc-500">
        New here? <Link to="/register" className="text-pulse-500 font-medium">Create an account</Link>
      </p>
      <p className="text-center text-xs text-zinc-400">Try seed user ada@pulse.app / password123</p>
    </div>
  );
}
