import { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Reveal from './pages/Reveal';
import Friends from './pages/Friends';
import Leagues from './pages/Leagues';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import { useAuth } from './store/auth';

function RequireAuth({ children }: { children: ReactNode }) {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="reveal" element={<Reveal />} />
        <Route path="friends" element={<Friends />} />
        <Route path="leagues" element={<Leagues />} />
        <Route path="profile" element={<Profile />} />
      </Route>
    </Routes>
  );
}
