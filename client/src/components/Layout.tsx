import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  function handleLogout() {
    logout();
    nav('/login');
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex-1 text-center py-3 text-xs font-medium ${
      isActive ? 'text-pulse-500' : 'text-zinc-500 dark:text-zinc-400'
    }`;

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto">
      <header className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
        <Link to="/" className="font-bold text-lg flex items-center gap-1">
          <span className="text-pulse-500">⚡</span> Pulse
        </Link>
        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span className={`flex items-center gap-1 ${user.streak_count >= 7 ? 'text-pulse-500 flame-active' : 'text-zinc-500'}`}>
              🔥 {user.streak_count}
            </span>
            <span className="font-mono font-semibold">{user.pulse_rating}</span>
            <button onClick={handleLogout} className="text-zinc-400 text-xs hover:text-zinc-700 dark:hover:text-zinc-200">
              ↪
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 overflow-y-auto pb-16">
        <Outlet />
      </main>

      {user && (
        <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 flex">
          <NavLink to="/" end className={linkClass}>Today</NavLink>
          <NavLink to="/reveal" className={linkClass}>Reveal</NavLink>
          <NavLink to="/friends" className={linkClass}>Friends</NavLink>
          <NavLink to="/leagues" className={linkClass}>Leagues</NavLink>
          <NavLink to="/profile" className={linkClass}>Profile</NavLink>
        </nav>
      )}
    </div>
  );
}
