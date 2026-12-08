import React, { useEffect, useState } from 'react';
import { Award, BarChart3, Bookmark, CheckCircle2, History, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

export default function HistoryProgressPage() {
  const [progress, setProgress] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.getProgress().catch(() => null),
      api.getChatHistory().catch(() => []),
      api.getBookmarks().catch(() => []),
    ])
      .then(([prog, chats, bms]) => {
        setProgress(prog);
        setChatHistory(chats);
        setBookmarks(bms);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDeleteBookmark = async (id) => {
    await api.deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  if (loading) return <StudyingLoader message="Loading your learning history & progress analytics..." />;

  const summary = progress?.summary || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Progress Summary Cards */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-extrabold text-slate-900">Progress Tracking &amp; Learning History</h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard label="Uploaded Notes" value={summary.documents_uploaded ?? 0} />
          <StatCard label="Questions Asked" value={summary.questions_asked ?? 0} />
          <StatCard label="Topics Completed" value={summary.topics_completed ?? 0} />
          <StatCard label="Vocabulary Saved" value={summary.vocabulary_saved ?? 0} />
          <StatCard label="Quizzes Taken" value={summary.quizzes_taken ?? 0} />
          <StatCard label="Avg Quiz Score" value={`${summary.average_quiz_score ?? 0}%`} highlight />
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Quiz Performance & Completed Topics */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-3">
            <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-600" /> Quiz Performance
            </h2>
            {progress?.recent_quizzes?.length ? (
              <div className="space-y-2.5">
                {progress.recent_quizzes.map((q) => (
                  <div key={q.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-slate-800">{q.topic}</p>
                      <p className="text-xs text-slate-500 capitalize">Difficulty: {q.difficulty}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-extrabold">
                      {q.score}/{q.total_questions} ({q.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No quiz attempts yet. Try the Quiz Generator!</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-3">
            <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Completed Topics
            </h2>
            {progress?.completed_topics?.length ? (
              <div className="flex flex-wrap gap-2">
                {progress.completed_topics.map((t) => (
                  <span key={t.id} className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                    {t.topic}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Mark topics complete in Programming, AI/ML, or LLMs to track progress.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-3">
            <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-indigo-600" /> Saved Bookmarks ({bookmarks.length})
            </h2>
            {bookmarks.length ? (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {bookmarks.map((bm) => (
                  <div key={bm.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-xs text-indigo-700">{bm.title}</p>
                      <button onClick={() => handleDeleteBookmark(bm.id)} className="text-slate-400 hover:text-red-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-3">{bm.content}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Bookmark helpful AI tutor answers to review them here.</p>
            )}
          </div>
        </div>

        {/* Chat History */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-4">
          <h2 className="font-extrabold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" /> Recent AI Tutor History
          </h2>
          {chatHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No chat history yet. Ask your first question in the RAG Chatbot!</p>
          ) : (
            <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
              {chatHistory.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl text-sm ${
                    item.role === 'user'
                      ? 'bg-indigo-600 text-white ml-8'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] opacity-75 mb-1">
                    <span className="font-bold uppercase">{item.role === 'user' ? 'You' : 'SmartLearn AI'}</span>
                    <span className="capitalize">{item.level}</span>
                  </div>
                  <p className="whitespace-pre-line leading-relaxed">{item.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, highlight = false }) {
  return (
    <div
      className={`rounded-2xl p-4 border shadow-sm ${
        highlight
          ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white border-transparent'
          : 'bg-white border-indigo-100 text-slate-900'
      }`}
    >
      <p className={`text-xs font-semibold ${highlight ? 'text-indigo-100' : 'text-slate-500'}`}>{label}</p>
      <p className="text-2xl font-extrabold mt-1">{value}</p>
    </div>
  );
}
