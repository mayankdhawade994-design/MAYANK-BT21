import React, { useEffect, useState } from 'react';
import { BookOpen, BookmarkPlus, Check, Languages, Lightbulb, Search, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

const POPULAR_TERMS = [
  'Tokenization',
  'Embeddings',
  'RAG',
  'Transformer',
  'Attention',
  'Overfitting',
  'Backpropagation',
  'Recursion',
  'API',
  'Vector Database',
];

export default function DictionaryPage() {
  const [word, setWord] = useState('Tokenization');
  const [result, setResult] = useState(null);
  const [vocabList, setVocabList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showHindi, setShowHindi] = useState(false);
  const [showExample, setShowExample] = useState(true);
  const [showRelated, setShowRelated] = useState(true);

  const loadVocabulary = () => {
    api.getVocabulary().then(setVocabList).catch(() => {});
  };

  const lookupWord = async (targetWord) => {
    const query = (targetWord ?? word).trim();
    if (!query) return;
    setWord(query);
    setLoading(true);
    setSaved(false);
    try {
      const res = await api.explainWord({ word: query, action: 'explain' });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    lookupWord('Tokenization');
    loadVocabulary();
  }, []);

  const handleAddVocab = async () => {
    if (!result) return;
    await api.saveVocabulary({
      word: result.word,
      meaning: result.meaning,
      simple_explanation: result.simple_explanation,
      example: result.example,
      related_terms: result.related_terms,
    });
    setSaved(true);
    loadVocabulary();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Word Meaning / Smart Dictionary</h1>
              <p className="text-xs text-slate-500">
                Understand technical words from Programming, AI, ML, LLMs, RAG, and Computer Science
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupWord(word);
            }}
            className="flex gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder="Enter any technical word (e.g., Tokenization, Backpropagation)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition"
            >
              Explain Word
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {POPULAR_TERMS.map((term) => (
              <button
                key={term}
                onClick={() => lookupWord(term)}
                className="px-3 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-indigo-100 p-6">
            <StudyingLoader message={`Decoding "${word}"...`} />
          </div>
        ) : result ? (
          <div className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold uppercase text-indigo-600">{result.category}</span>
                <h2 className="text-2xl font-extrabold text-slate-900">{result.word}</h2>
              </div>
              <button
                onClick={handleAddVocab}
                disabled={saved}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  saved ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {saved ? <Check className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                {saved ? 'Added to My Vocabulary' : 'Add to My Vocabulary'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowHindi(!showHindi)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  showHindi ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-700'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> Explain in Hindi
              </button>
              <button
                onClick={() => setShowExample(!showExample)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  showExample ? 'bg-sky-600 text-white' : 'bg-sky-50 text-sky-700'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" /> Give Example
              </button>
              <button
                onClick={() => setShowRelated(!showRelated)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  showRelated ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Show Related Words
              </button>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
              <p className="text-xs font-bold uppercase text-indigo-700 mb-1">Meaning</p>
              <p className="text-sm text-slate-800">{result.meaning}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-bold uppercase text-slate-600 mb-1">Simple Explanation</p>
              <p className="text-sm text-slate-800">{result.simple_explanation}</p>
            </div>

            {showHindi && (
              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
                <p className="text-xs font-bold uppercase text-purple-700 mb-1">Explain in Hindi</p>
                <p className="text-sm text-slate-800">{result.hindi_explanation}</p>
              </div>
            )}

            {showExample && (
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
                <p className="text-xs font-bold uppercase text-sky-700 mb-1">Example</p>
                <p className="text-sm text-slate-800">{result.example}</p>
              </div>
            )}

            {showRelated && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">Related Terms</p>
                <div className="flex flex-wrap gap-2">
                  {result.related_terms.map((t) => (
                    <button
                      key={t}
                      onClick={() => lookupWord(t)}
                      className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-600 hover:text-white transition"
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Saved Vocabulary Sidebar */}
      <aside className="lg:col-span-4 bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm h-fit space-y-4">
        <h2 className="font-extrabold text-slate-900">My Vocabulary ({vocabList.length})</h2>
        {vocabList.length === 0 ? (
          <p className="text-xs text-slate-500">
            Save technical words you want to revise before exams. They will appear here!
          </p>
        ) : (
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
            {vocabList.map((item) => (
              <div
                key={item.id}
                onClick={() => lookupWord(item.word)}
                className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 cursor-pointer transition"
              >
                <p className="font-bold text-sm text-indigo-700">{item.word}</p>
                <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{item.meaning}</p>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
