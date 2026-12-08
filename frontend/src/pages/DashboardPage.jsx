import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  Code2,
  Cpu,
  FileUp,
  HelpCircle,
  History,
  ListChecks,
  Network,
  Search,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DASHBOARD_SECTIONS = [
  {
    title: 'Programming Language Learning',
    description: 'Master Python, Java, C, C++, JavaScript, HTML, CSS, SQL, and PHP with syntax, OOP, and practice.',
    to: '/learn/programming',
    icon: Code2,
    gradient: 'from-blue-600 to-indigo-600',
  },
  {
    title: 'AI and Machine Learning',
    description: 'Explore Supervised, Unsupervised, RL, Neural Networks, CNN, RNN, NLP, and Model Evaluation.',
    to: '/learn/ai-ml',
    icon: Cpu,
    gradient: 'from-indigo-600 to-violet-600',
  },
  {
    title: 'LLM Learning',
    description: 'Understand Transformers, Tokenization, Embeddings, Attention, RAG, Vector DBs, and LangChain.',
    to: '/learn/llms',
    icon: Brain,
    gradient: 'from-purple-600 to-fuchsia-600',
  },
  {
    title: 'RAG AI Chatbot',
    description: 'Ask questions across your uploaded PDF/DOCX/TXT notes with Beginner, Intermediate & Advanced levels.',
    to: '/chat',
    icon: Bot,
    gradient: 'from-sky-600 to-indigo-600',
  },
  {
    title: 'Word Meaning / Smart Dictionary',
    description: 'Decode any technical term with simple meanings, examples, Hindi explanations, and My Vocabulary.',
    to: '/dictionary',
    icon: BookOpen,
    gradient: 'from-indigo-500 to-purple-500',
  },
  {
    title: 'Mind Map Generator',
    description: 'Generate interactive, color-coded, zoomable mind maps from notes or topics and export as PNG/PDF.',
    to: '/mindmap',
    icon: Network,
    gradient: 'from-violet-600 to-purple-600',
  },
  {
    title: 'Smart Notes Generator',
    description: 'Convert lengthy study notes into Quick, Detailed, or Exam-ready 2, 4 & 6-mark revision points.',
    to: '/smart-points',
    icon: ListChecks,
    gradient: 'from-blue-600 to-cyan-600',
  },
  {
    title: 'Quiz Generator',
    description: 'Practice MCQs, True/False, Fill in the blanks, Short answers, and Technical interview questions.',
    to: '/quiz',
    icon: HelpCircle,
    gradient: 'from-indigo-600 to-sky-600',
  },
  {
    title: 'My Learning History',
    description: 'Review your past AI tutor conversations, saved bookmarks, and uploaded study materials.',
    to: '/history',
    icon: History,
    gradient: 'from-purple-600 to-indigo-600',
  },
  {
    title: 'Progress Tracking',
    description: 'Track completed topics, uploaded notes, saved vocabulary, and quiz performance analytics.',
    to: '/history?tab=progress',
    icon: BarChart3,
    gradient: 'from-emerald-600 to-teal-600',
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getProgress().then((res) => setStats(res.summary)).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/chat?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Banner & Search Bar */}
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-sky-200" />
            Welcome back, {user?.full_name || 'Student'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Your Personal AI Learning Workspace
          </h1>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-indigo-200 absolute left-4 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="What do you want to learn today?"
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white/95 text-slate-900 placeholder-slate-400 font-medium text-sm shadow-lg outline-none focus:ring-4 focus:ring-sky-300/40"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm shadow-lg transition shrink-0"
            >
              Ask AI Tutor
            </button>
          </form>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold transition"
            >
              <FileUp className="w-3.5 h-3.5" /> Upload PDF / DOCX / TXT Notes
            </Link>
            {stats && (
              <>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-medium">
                  Notes: {stats.documents_uploaded}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-medium">
                  Questions Asked: {stats.questions_asked}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-medium">
                  Avg Quiz: {stats.average_quiz_score}%
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 10 Dashboard Feature Cards */}
      <section>
        <h2 className="text-lg font-bold text-slate-800 mb-4">Explore Learning Modules &amp; AI Tools</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {DASHBOARD_SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.to}
                className="group bg-white rounded-2xl p-5 border border-indigo-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.gradient} text-white flex items-center justify-center mb-4 shadow-md group-hover:scale-105 transition`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1.5 group-hover:text-indigo-700 transition">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition">
                  Open module &rarr;
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
