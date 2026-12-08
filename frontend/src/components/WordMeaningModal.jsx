import React, { useEffect, useState } from 'react';
import { BookOpen, BookmarkPlus, Check, Languages, Lightbulb, Sparkles, X } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from './StudyingLoader';

export default function WordMeaningModal({ word, context = '', onClose, onSelectWord }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('explain'); // explain | hindi | example | related
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!word) return;
    setLoading(true);
    setError('');
    setSaved(false);
    api
      .explainWord({ word, context, action: 'explain' })
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [word, context]);

  if (!word) return null;

  const handleSaveVocabulary = async () => {
    if (!data) return;
    try {
      await api.saveVocabulary({
        word: data.word,
        meaning: data.meaning,
        simple_explanation: data.simple_explanation,
        example: data.example,
        related_terms: data.related_terms,
      });
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-indigo-100 max-w-xl w-full overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-indigo-200" />
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">Smart Word Meaning</p>
              <h3 className="text-xl font-bold">{word}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/20 transition"
            aria-label="Close word explanation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <StudyingLoader message={`Analyzing "${word}"...`} />
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>
          ) : data ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveTab('explain')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'explain'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Explain Word
                </button>
                <button
                  onClick={() => setActiveTab('hindi')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'hindi'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" /> Explain in Hindi
                </button>
                <button
                  onClick={() => setActiveTab('example')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'example'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Give Example
                </button>
                <button
                  onClick={() => setActiveTab('related')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeTab === 'related'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  Show Related Words
                </button>
              </div>

              {activeTab === 'explain' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
                    <p className="text-xs font-bold uppercase text-indigo-600 mb-1">Meaning</p>
                    <p className="text-slate-800 text-sm leading-relaxed">{data.meaning}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-100">
                    <p className="text-xs font-bold uppercase text-purple-600 mb-1">Simple Explanation</p>
                    <p className="text-slate-800 text-sm leading-relaxed">{data.simple_explanation}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs font-bold uppercase text-slate-500 mb-1">Example</p>
                    <p className="text-slate-700 text-sm">{data.example}</p>
                  </div>
                </div>
              )}

              {activeTab === 'hindi' && (
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
                  <p className="text-xs font-bold uppercase text-purple-700 mb-2">Hindi Explanation (हिंदी में व्याख्या)</p>
                  <p className="text-slate-800 text-base leading-relaxed">{data.hindi_explanation}</p>
                </div>
              )}

              {activeTab === 'example' && (
                <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
                  <p className="text-xs font-bold uppercase text-sky-700 mb-2">Practical Example</p>
                  <p className="text-slate-800 text-sm leading-relaxed">{data.example}</p>
                </div>
              )}

              {activeTab === 'related' && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xs font-bold uppercase text-emerald-700 mb-2">Related Technical Terms</p>
                  <div className="flex flex-wrap gap-2">
                    {data.related_terms.map((term) => (
                      <button
                        key={term}
                        onClick={() => onSelectWord && onSelectWord(term)}
                        className="px-3 py-1.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-600 hover:text-white transition"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                  Category: {data.category}
                </span>
                <button
                  onClick={handleSaveVocabulary}
                  disabled={saved}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                    saved
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                  }`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                  {saved ? 'Added to My Vocabulary' : 'Add to My Vocabulary'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
