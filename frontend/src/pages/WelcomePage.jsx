import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Brain, Code2, FileText, Network, Sparkles } from 'lucide-react';

export default function WelcomePage() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-purple-900 text-white">
      {/* Tech grid & floating code/book graphics */}
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }}
      />
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-purple-500/25 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-purple-500 flex items-center justify-center font-extrabold text-lg shadow-lg">
            S
          </div>
          <span className="font-bold text-xl tracking-tight">SmartLearn AI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/auth?mode=login"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-indigo-100 hover:bg-white/10 transition"
          >
            Login
          </Link>
          <Link
            to="/auth?mode=register"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-white text-indigo-900 hover:bg-indigo-50 shadow-lg transition"
          >
            Registration
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-10 pb-20 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-sky-200 backdrop-blur-sm">
            <Sparkles className="w-4 h-4 text-sky-300" />
            RAG-Powered Intelligent Learning &amp; Knowledge Assistant
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight">
            Welcome to <span className="bg-gradient-to-r from-sky-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">SmartLearn AI</span>
          </h1>

          <p className="text-lg sm:text-xl text-indigo-100/90 leading-relaxed max-w-xl">
            Your Personal AI Learning Assistant – Understand Anything, Learn Everything.
          </p>

          <p className="text-sm text-indigo-200/80 max-w-xl leading-relaxed">
            Upload your PDF, DOCX, or TXT study notes, ask questions with page-level citations, decode complex technical words, generate interactive mind maps, and master Python, AI, ML, and LLMs.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/auth?mode=register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-500 hover:from-sky-300 hover:to-indigo-400 text-slate-950 font-bold shadow-xl shadow-indigo-950/50 transition transform hover:-translate-y-0.5"
            >
              Get Started <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/auth?mode=login"
              className="px-6 py-3.5 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 font-semibold backdrop-blur-sm transition"
            >
              Login
            </Link>
            <Link
              to="/auth?mode=register"
              className="px-6 py-3.5 rounded-2xl border border-purple-300/30 bg-purple-500/20 hover:bg-purple-500/30 font-semibold backdrop-blur-sm transition"
            >
              Register
            </Link>
          </div>
        </div>

        {/* Animated AI + Education Illustration */}
        <div className="relative flex items-center justify-center">
          <div className="relative w-full max-w-md aspect-square rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md p-8 shadow-2xl flex flex-col justify-between">
            {/* Floating Code & Book Badges */}
            <div className="absolute -top-5 -left-4 px-3.5 py-2 rounded-2xl bg-indigo-600 border border-indigo-400 shadow-lg flex items-center gap-2 animate-float-slow">
              <Code2 className="w-4 h-4 text-sky-300" />
              <span className="font-mono text-xs font-bold">{'def learn_ai():'}</span>
            </div>
            <div className="absolute -bottom-4 -right-4 px-3.5 py-2 rounded-2xl bg-purple-600 border border-purple-400 shadow-lg flex items-center gap-2 animate-float-delayed">
              <BookOpen className="w-4 h-4 text-amber-200" />
              <span className="text-xs font-bold">PDF + RAG Notes</span>
            </div>
            <div className="absolute top-1/2 -right-6 px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 font-mono text-xs font-extrabold shadow-lg animate-pulse-soft">
              {'{Vector DB}'}
            </div>

            {/* Central SVG Illustration */}
            <svg viewBox="0 0 320 240" className="w-full h-56 mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="160" cy="115" r="82" fill="url(#heroGlow)" opacity="0.35" />
              {/* Open Book */}
              <path d="M55 170 C95 152, 132 155, 160 172 C188 155, 225 152, 265 170 L265 195 C225 180, 188 182, 160 198 C132 182, 95 180, 55 195 Z" fill="#FFFFFF" />
              <path d="M160 172 L160 198" stroke="#6366F1" strokeWidth="3" />
              {/* AI Neural Nodes */}
              <circle cx="160" cy="88" r="26" fill="#4F46E5" stroke="#A5B4FC" strokeWidth="3" />
              <circle cx="98" cy="112" r="14" fill="#7C3AED" stroke="#DDD6FE" strokeWidth="2" className="animate-pulse" />
              <circle cx="222" cy="112" r="14" fill="#0284C7" stroke="#BAE6FD" strokeWidth="2" className="animate-pulse" />
              <circle cx="122" cy="52" r="11" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="2" />
              <circle cx="198" cy="52" r="11" fill="#A855F7" stroke="#F3E8FF" strokeWidth="2" />
              <line x1="160" y1="88" x2="98" y2="112" stroke="#C7D2FE" strokeWidth="2" />
              <line x1="160" y1="88" x2="222" y2="112" stroke="#C7D2FE" strokeWidth="2" />
              <line x1="160" y1="88" x2="122" y2="52" stroke="#C7D2FE" strokeWidth="2" />
              <line x1="160" y1="88" x2="198" y2="52" stroke="#C7D2FE" strokeWidth="2" />
              <text x="160" y="93" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="bold" fontFamily="monospace">AI</text>
              <defs>
                <radialGradient id="heroGlow">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
                </radialGradient>
              </defs>
            </svg>

            <div className="grid grid-cols-3 gap-3 text-center pt-2">
              <div className="p-3 rounded-2xl bg-white/10">
                <Brain className="w-5 h-5 mx-auto mb-1 text-sky-300" />
                <p className="text-xs font-semibold">RAG Tutor</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/10">
                <Network className="w-5 h-5 mx-auto mb-1 text-purple-300" />
                <p className="text-xs font-semibold">Mind Maps</p>
              </div>
              <div className="p-3 rounded-2xl bg-white/10">
                <FileText className="w-5 h-5 mx-auto mb-1 text-indigo-200" />
                <p className="text-xs font-semibold">Smart Notes</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
