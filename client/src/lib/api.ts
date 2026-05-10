const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('pulse_token');
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) throw new Error(json.error || 'Request failed');
  return json.data as T;
}

export const auth = {
  login: (email: string, password: string) =>
    api<{ token: string; user: any }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email: string, password: string, username: string, display_name?: string) =>
    api<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, username, display_name }),
    }),
  me: () => api('/auth/me'),
};

export const challenge = {
  today: () => api('/challenge/today'),
  answer: (challenge_id: number, answer: string, time_taken_seconds: number) =>
    api('/challenge/answer', { method: 'POST', body: JSON.stringify({ challenge_id, answer, time_taken_seconds }) }),
  reveal: () => api('/challenge/reveal'),
  history: () => api('/challenge/history'),
  trigger: () => api('/challenge/trigger', { method: 'POST' }),
};

export const friends = {
  list: () => api<{ friends: any[]; pending: any[] }>('/friends/list'),
  request: (username: string) => api('/friends/request', { method: 'POST', body: JSON.stringify({ username }) }),
  accept: (friendship_id: number) =>
    api('/friends/accept', { method: 'POST', body: JSON.stringify({ friendship_id }) }),
};

export const leagues = {
  mine: () => api<any[]>('/leagues/mine'),
  create: (name: string) => api('/leagues/create', { method: 'POST', body: JSON.stringify({ name }) }),
  join: (invite_code: string) => api('/leagues/join', { method: 'POST', body: JSON.stringify({ invite_code }) }),
  leaderboard: (id: number) => api(`/leagues/${id}/leaderboard`),
};

export const leaderboard = {
  friends: () => api<any[]>('/leaderboard/friends'),
};
