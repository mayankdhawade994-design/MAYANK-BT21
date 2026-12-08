import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  Brain,
  FileUp,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chat', label: 'RAG Chatbot', icon: Bot },
  { to: '/upload', label: 'Upload Notes', icon: FileUp },
  { to: '/learn/programming', label: 'Programming', icon: BookOpen },
  { to: '/learn/ai-ml', label: 'AI & ML', icon: Sparkles },
  { to: '/learn/llms', label: 'LLMs', icon: Brain },
  { to: '/dictionary', label: 'Dictionary', icon: GraduationCap },
  { to: '/mindmap', label: 'Mind Map', icon: Brain },
  { to: '/smart-points', label: 'Smart Points', icon: ListChecks },
  { to: '/quiz', label: 'Quiz', icon: HelpCircle },
  { to: '/history', label: 'History & Progress', icon: History },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-indigo-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
            S
          </div>
          <div>
            <span className="font-extrabold text-lg bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              SmartLearn AI
            </span>
          </div>
        </Link>

        {/* Desktop compact nav */}
        <nav className="hidden lg:flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.slice(0, 7).map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-600 bg-indigo-50 px-3 py-1.5 rounded-full">
              {user.full_name}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Quick-Jump Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-indigo-100 bg-white px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold ${
                  active ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
