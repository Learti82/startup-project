import { create } from 'zustand';

interface User {
  id: number;
  email: string;
  username: string;
  display_name: string;
  pulse_rating: number;
  streak_count: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: (() => {
    const raw = localStorage.getItem('pulse_user');
    return raw ? (JSON.parse(raw) as User) : null;
  })(),
  token: localStorage.getItem('pulse_token'),
  setAuth: (token, user) => {
    localStorage.setItem('pulse_token', token);
    localStorage.setItem('pulse_user', JSON.stringify(user));
    set({ token, user });
  },
  setUser: (user) => {
    localStorage.setItem('pulse_user', JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('pulse_token');
    localStorage.removeItem('pulse_user');
    set({ token: null, user: null });
  },
}));
