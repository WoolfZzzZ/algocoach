import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Code2,
  LayoutDashboard,
  Target,
  Sparkles,
  BarChart2,
  History,
  RotateCw,
  LogOut,
  UserCheck,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { codeforcesApi } from '../services/api';

export const Navbar = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState(null);

  const handleSync = async () => {
    if (!user?.codeforcesHandle) {
      navigate('/dashboard');
      return;
    }

    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await codeforcesApi.syncSubmissions();
      if (res.data.success) {
        setSyncMsg('Synced!');
        await refreshUser();
        setTimeout(() => setSyncMsg(null), 3000);
      }
    } catch (err) {
      setSyncMsg('Sync error');
      setTimeout(() => setSyncMsg(null), 3000);
    } finally {
      setSyncing(false);
    }
  };

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/recommendations', label: 'Problem of the Day', icon: Target },
    { to: '/practice', label: 'Practice Problems', icon: Code2 },
    { to: '/analytics', label: 'Analytics', icon: BarChart2 },
    { to: '/submissions', label: 'Submissions', icon: History },
    { to: '/coach', label: 'AI Coach', icon: Sparkles },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <NavLink to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition">
              <Code2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                AlgoCoach
              </span>
              <span className="block text-[10px] text-indigo-400 font-mono tracking-wider uppercase font-semibold">
                AI CP Mentor
              </span>
            </div>
          </NavLink>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition ${
                      isActive
                        ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* User Controls */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {user.codeforcesHandle ? (
                  <button
                    onClick={handleSync}
                    disabled={syncing}
                    title="Click to sync Codeforces submissions"
                    className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 transition"
                  >
                    <RotateCw className={`w-3.5 h-3.5 text-indigo-400 ${syncing ? 'animate-spin' : ''}`} />
                    <span>{syncMsg || user.codeforcesHandle}</span>
                  </button>
                ) : (
                  <NavLink
                    to="/"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition"
                  >
                    Connect Handle
                  </NavLink>
                )}

                <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                  <div className="text-right hidden lg:block">
                    <div className="text-xs font-medium text-slate-200">{user.name}</div>
                    <div className="text-[11px] text-slate-400 truncate max-w-[120px]">{user.email}</div>
                  </div>
                  <button
                    onClick={logout}
                    title="Sign Out"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <NavLink
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white transition"
                >
                  Log In
                </NavLink>
                <NavLink
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-sm"
                >
                  Sign Up
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
