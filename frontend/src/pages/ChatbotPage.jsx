import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Bot,
  FileText,
  ListChecks,
  Network,
  Send,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';
import WordMeaningModal from '../components/WordMeaningModal';

const STARTER_QUESTIONS = [
  'What is Machine Learning?',
  'Explain RAG.',
  'What is tokenization?',
  'What is an API?',
  'Explain the difference between Python and Java.',
  'What is an embedding?',
  'Explain Transformers with an example.',
];

export default function ChatbotPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [level, setLevel] = useState('intermediate');
  const [mode, setMode] = useState('auto');
  const [question, setQuestion] = useState(searchParams.get('q') || '');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [wordModal, setWordModal] = useState(null);
  const [bookmarkMsg, setBookmarkMsg] = useState('');

  useEffect(() => {
    api.getDocuments().then(setDocuments).catch(() => {});
  }, []);

  const askQuestion = async (qText) => {
    const trimmed = (qText ?? question).trim();
    if (!trimmed) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setQuestion('');
    setLoading(true);
    setBookmarkMsg('');

    try {
      const res = await api.chat({
        question: trimmed,
        level,
        document_id: selectedDocId ? Number(selectedDocId) : null,
        mode,
      });
      setMessages((prev) => [...prev, { role: 'assistant', question: trimmed, ...res }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', error: err.message, answer: err.message, keywords: [], related_questions: [], sources: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookmark = async (msg) => {
    try {
      await api.createBookmark({
        title: msg.question || 'AI Tutor Answer',
        category: msg.answer_mode === 'document_based' ? 'Document RAG' : 'General Knowledge',
        content: msg.answer,
      });
      setBookmarkMsg('Saved to Bookmarks!');
    } catch {
      setBookmarkMsg('Could not save bookmark');
    }
  };

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.split(/\s+/).length <= 3 && sel.length >= 2 && sel.length <= 40) {
      const clean = sel.replace(/[^a-zA-Z0-9+#-]/g, '');
      if (clean) setWordModal({ word: clean, context: '' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid lg:grid-cols-12 gap-6">
      {/* Left Controls Panel */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-600" />
            <h1 className="font-extrabold text-slate-900">RAG AI Tutor</h1>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Explanation Level</label>
            <div className="grid grid-cols-3 gap-1.5">
              {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    level === lvl ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Knowledge Source</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white outline-none focus:border-indigo-500"
            >
              <option value="">All My Uploaded Notes</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.original_filename} ({d.subject})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Answer Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white outline-none focus:border-indigo-500"
            >
              <option value="auto">Auto (Notes First, Then General)</option>
              <option value="document_only">Uploaded Notes Only</option>
              <option value="general">General CS Knowledge</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-600 mb-2">Try Asking:</p>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_QUESTIONS.map((sq) => (
                <button
                  key={sq}
                  type="button"
                  onClick={() => askQuestion(sq)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium transition"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat & Smart Learning Interface */}
      <section className="lg:col-span-8 xl:col-span-9 flex flex-col bg-white rounded-2xl border border-indigo-100 shadow-sm overflow-hidden min-h-[75vh]">
        <div className="px-6 py-3.5 border-b border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-purple-50/70 flex items-center justify-between">
          <p className="text-xs font-semibold text-indigo-800">
            Tip: Highlight any technical word in an answer to open its Smart Word Meaning!
          </p>
          {bookmarkMsg && <span className="text-xs font-bold text-emerald-600">{bookmarkMsg}</span>}
        </div>

        <div onMouseUp={handleTextSelection} className="flex-1 p-6 space-y-6 overflow-y-auto">
          {messages.length === 0 && !loading && (
            <div className="text-center py-14 max-w-md mx-auto space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Ask Anything About Your Notes or CS</h2>
              <p className="text-sm text-slate-500">
                SmartLearn AI retrieves relevant chunks from your uploaded PDFs/DOCX/TXT first, cites page numbers, and clearly marks general CS knowledge answers.
              </p>
            </div>
          )}

          {messages.map((m, idx) =>
            m.role === 'user' ? (
              <div key={idx} className="flex justify-end">
                <div className="max-w-xl px-4 py-3 rounded-2xl rounded-tr-sm bg-indigo-600 text-white text-sm font-medium shadow-sm">
                  {m.content}
                </div>
              </div>
            ) : (
              <div key={idx} className="bg-slate-50/80 border border-indigo-100 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      m.answer_mode === 'document_based'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {m.answer_mode === 'document_based'
                      ? 'Document-Based Answer (From Your Notes)'
                      : 'General Knowledge Answer'}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 capitalize">
                    Level: {m.level || level}
                  </span>
                </div>

                {/* 1. Simple Definition & Main Answer */}
                {m.simple_definition && (
                  <div className="p-3.5 rounded-xl bg-white border border-indigo-100">
                    <p className="text-xs font-bold uppercase text-indigo-600 mb-1">1. Simple Definition</p>
                    <p className="text-sm text-slate-800 leading-relaxed">{m.simple_definition}</p>
                  </div>
                )}

                {/* 2. Detailed Explanation */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                  <p className="text-xs font-bold uppercase text-purple-600 mb-1">2. Detailed Explanation</p>
                  <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {m.detailed_explanation || m.answer}
                  </p>
                </div>

                {/* 3. Real-World Example */}
                {m.real_world_example && (
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
                    <p className="text-xs font-bold uppercase text-amber-700 mb-1">3. Real-World Example</p>
                    <p className="text-sm text-slate-800">{m.real_world_example}</p>
                  </div>
                )}

                {/* 4. Important Keywords */}
                {m.keywords?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500 mb-1.5">
                      4. Important Keywords (Click to Explain)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {m.keywords.map((kw) => (
                        <button
                          key={kw}
                          onClick={() => setWordModal({ word: kw, context: m.answer })}
                          className="px-2.5 py-1 rounded-full bg-indigo-100 hover:bg-indigo-600 hover:text-white text-indigo-800 text-xs font-semibold transition"
                        >
                          {kw}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Source References */}
                {m.sources?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                    <p className="text-xs font-bold uppercase text-emerald-800 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" /> Source Document &amp; Page References
                    </p>
                    {m.sources.map((src, sIdx) => (
                      <div key={sIdx} className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-emerald-100">
                        <span className="font-bold text-emerald-800">
                          {src.document_name} — Page {src.page_number}
                        </span>{' '}
                        <span className="text-slate-400">(Similarity: {src.score})</span>
                        <p className="text-slate-600 mt-1">{src.excerpt}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 5 & 6. Mind Map, Smart Points & Bookmark Actions */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => navigate(`/mindmap?topic=${encodeURIComponent(m.question || 'Study Concept')}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-100 text-purple-800 hover:bg-purple-200 text-xs font-bold transition"
                  >
                    <Network className="w-3.5 h-3.5" /> 5. Mind Map
                  </button>
                  <button
                    onClick={() => navigate(`/smart-points?topic=${encodeURIComponent(m.question || 'Study Concept')}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 text-sky-800 hover:bg-sky-200 text-xs font-bold transition"
                  >
                    <ListChecks className="w-3.5 h-3.5" /> 6. Smart Revision Points
                  </button>
                  <button
                    onClick={() => handleBookmark(m)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200 text-slate-700 hover:bg-slate-300 text-xs font-bold transition"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Bookmark
                  </button>
                </div>

                {/* 7. Related Follow-up Questions */}
                {m.related_questions?.length > 0 && (
                  <div className="pt-2 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-500 mb-1.5">7. Related Follow-up Questions:</p>
                    <div className="flex flex-wrap gap-2">
                      {m.related_questions.map((rq, rIdx) => (
                        <button
                          key={rIdx}
                          onClick={() => askQuestion(rq)}
                          className="text-xs px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-medium transition"
                        >
                          {rq}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}

          {loading && <StudyingLoader message="Searching your notes & generating structured explanation..." />}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion();
          }}
          className="p-4 border-t border-indigo-100 bg-slate-50 flex gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about your uploaded notes or any CS/AI topic..."
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 transition shadow-sm"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </section>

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
