import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Bot, CheckCircle2, Code2, Network, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';
import WordMeaningModal from '../components/WordMeaningModal';

export default function LearningCategoryPage() {
  const { category } = useParams(); // programming | ai-ml | llms
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [completedSet, setCompletedSet] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [wordModal, setWordModal] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getCatalog(), api.getProgress().catch(() => ({ completed_topics: [] }))])
      .then(([cat, prog]) => {
        setCatalog(cat);
        const done = new Set((prog.completed_topics || []).map((t) => t.topic));
        setCompletedSet(done);

        if (category === 'programming' && cat.programming_languages.length) {
          setSelectedSlug(cat.programming_languages[0].slug);
        } else if (category === 'ai-ml' && cat.ai_ml.length) {
          setSelectedSlug(cat.ai_ml[0].slug);
        } else if (cat.llms.length) {
          setSelectedSlug(cat.llms[0].slug);
        }
      })
      .finally(() => setLoading(false));
  }, [category]);

  const handleMarkCompleted = async (topicName) => {
    await api.markProgress({ category, topic: topicName, completed: true });
    setCompletedSet((prev) => new Set([...prev, topicName]));
  };

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.split(/\s+/).length <= 3 && sel.length >= 2 && sel.length <= 40) {
      setWordModal({ word: sel.replace(/[^a-zA-Z0-9+#-]/g, ''), context: '' });
    }
  };

  if (loading) return <StudyingLoader message="Loading structured study curriculum..." />;
  if (!catalog) return null;

  const isProg = category === 'programming';
  const items = isProg
    ? catalog.programming_languages
    : category === 'ai-ml'
    ? catalog.ai_ml
    : catalog.llms;

  const currentItem = items.find((i) => i.slug === selectedSlug) || items[0];
  const currentTitle = isProg ? currentItem.name : currentItem.title;

  const categoryHeader = isProg
    ? { title: 'Programming Languages', subtitle: 'Syntax, data types, OOP, examples & practice questions', icon: Code2 }
    : category === 'ai-ml'
    ? { title: 'Artificial Intelligence & Machine Learning', subtitle: 'Core ML paradigms, neural networks, CNN, RNN, NLP & evaluation', icon: Sparkles }
    : { title: 'Large Language Models (LLMs)', subtitle: 'Transformers, tokenization, embeddings, attention, RAG & LangChain', icon: BookOpen };

  const HeaderIcon = categoryHeader.icon;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md">
            <HeaderIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{categoryHeader.title}</h1>
            <p className="text-xs text-slate-500">{categoryHeader.subtitle} • Highlight any word to explain it</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Link to="/learn/programming" className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${isProg ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            Programming
          </Link>
          <Link to="/learn/ai-ml" className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${category === 'ai-ml' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            AI &amp; ML
          </Link>
          <Link to="/learn/llms" className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${category === 'llms' ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
            LLMs
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Sidebar Topic List */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-indigo-100 p-3 shadow-sm h-fit space-y-1">
          {items.map((item) => {
            const label = isProg ? item.name : item.title;
            const active = item.slug === currentItem.slug;
            const isDone = completedSet.has(label);
            return (
              <button
                key={item.slug}
                onClick={() => setSelectedSlug(item.slug)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold transition ${
                  active ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 hover:bg-indigo-50'
                }`}
              >
                <span className="truncate">{label}</span>
                {isDone && (
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${active ? 'text-sky-200' : 'text-emerald-500'}`} />
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Panel */}
        <div
          onMouseUp={handleTextSelection}
          className="lg:col-span-8 xl:col-span-9 bg-white rounded-2xl border border-indigo-100 p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">{currentTitle}</h2>
              <p className="text-sm text-slate-600 mt-1">
                {isProg ? currentItem.tagline : currentItem.summary}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate(`/chat?q=${encodeURIComponent(`Explain ${currentTitle} with an example`)}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold transition"
              >
                <Bot className="w-4 h-4" /> Ask AI Tutor
              </button>
              <button
                onClick={() => navigate(`/mindmap?topic=${encodeURIComponent(currentTitle)}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold transition"
              >
                <Network className="w-4 h-4" /> Mind Map
              </button>
              <button
                onClick={() => handleMarkCompleted(currentTitle)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  completedSet.has(currentTitle)
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {completedSet.has(currentTitle) ? 'Completed' : 'Mark Complete'}
              </button>
            </div>
          </div>

          {isProg ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {Object.entries(currentItem.sections).map(([key, val]) => {
                if (key === 'examples' || key === 'practice_questions') return null;
                return (
                  <div key={key} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1.5">
                      {key.replace(/_/g, ' ')}
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed">{val}</p>
                  </div>
                );
              })}

              <div className="sm:col-span-2 p-4 rounded-xl bg-slate-900 text-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300 mb-2">Code Example</h3>
                <pre className="text-xs font-mono whitespace-pre-wrap overflow-x-auto">
                  {currentItem.sections.examples.replace(/```[a-z]*\n?|```/g, '')}
                </pre>
              </div>

              <div className="sm:col-span-2 p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">Practice Questions</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-800">
                  {currentItem.sections.practice_questions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-2">Key Concepts</h3>
                <ul className="space-y-2">
                  {currentItem.key_points.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-700 mb-1.5">Practical Example</h3>
                <p className="text-sm text-slate-800 leading-relaxed">{currentItem.example}</p>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Quick Word Lookup:</span>
                {['Tokenization', 'Embeddings', 'Transformers', 'RAG', 'Overfitting'].map((w) => (
                  <button
                    key={w}
                    onClick={() => setWordModal({ word: w, context: currentItem.summary })}
                    className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-indigo-100 text-indigo-700 font-semibold transition"
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {wordModal && (
        <WordMeaningModal
          word={wordModal.word}
          context={wordModal.context}
          onClose={() => setWordModal(null)}
          onSelectWord={(nextWord) => setWordModal({ word: nextWord, context: '' })}
        />
      )}
    </div>
  );
}
