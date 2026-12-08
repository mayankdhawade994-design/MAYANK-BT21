import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookCheck, ListChecks, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

export default function SmartPointsPage() {
  const [searchParams] = useSearchParams();
  const [topic, setTopic] = useState(searchParams.get('topic') || 'Retrieval-Augmented Generation');
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [formatType, setFormatType] = useState('detailed'); // quick | detailed | exam
  const [documentBased, setDocumentBased] = useState(true);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getDocuments().then(setDocuments).catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await api.generateSmartPoints({
        topic,
        document_id: selectedDocId ? Number(selectedDocId) : null,
        format_type: formatType,
        document_based: documentBased,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGenerate();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <ListChecks className="w-6 h-6 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Smart Points Generator</h1>
            <p className="text-xs text-slate-500">
              Convert lengthy study notes into exam-oriented revision points and 2, 4 &amp; 6-mark answers
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Study Notes (Optional)</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-indigo-500"
            >
              <option value="">All Uploaded Notes</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.original_filename}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Learning Format</label>
            <select
              value={formatType}
              onChange={(e) => setFormatType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-indigo-500"
            >
              <option value="quick">1. Quick Learning (Short Points)</option>
              <option value="detailed">2. Detailed Learning (Full Explanation)</option>
              <option value="exam">3. Exam Preparation (2, 4 &amp; 6-Mark Answers)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={documentBased}
              onChange={(e) => setDocumentBased(e.target.checked)}
              className="rounded text-indigo-600"
            />
            Ground in my uploaded notes when available (Document-Based Mode)
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-indigo-700 hover:to-purple-700 transition"
          >
            <Sparkles className="w-4 h-4" /> Generate Smart Points
          </button>
        </div>
      </form>

      {loading ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-8">
          <StudyingLoader message="Structuring exam-ready smart revision points..." />
        </div>
      ) : data ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <h2 className="text-xl font-extrabold text-slate-900">{data.topic}</h2>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                data.grounding_mode === 'document_based'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-sky-100 text-sky-800'
              }`}
            >
              {data.grounding_mode === 'document_based' ? 'Grounded in Uploaded Notes' : 'General CS Knowledge'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
            <h3 className="text-xs font-bold uppercase text-indigo-700 mb-1">Definition</h3>
            <p className="text-sm text-slate-800">{data.definition}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <SectionList title="Important Points" items={data.important_points} color="indigo" />
            <SectionList title="Key Features" items={data.key_features} color="purple" />
            <SectionList title="Working Process" items={data.working_process} color="sky" />
            <SectionList title="Applications" items={data.applications} color="emerald" />
            <SectionList title="Advantages" items={data.advantages} color="emerald" />
            <SectionList title="Disadvantages" items={data.disadvantages} color="amber" />
          </div>

          <SectionList title="Examples" items={data.examples} color="slate" />

          <div>
            <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">Important Keywords</h3>
            <div className="flex flex-wrap gap-2">
              {data.important_keywords.map((kw) => (
                <span key={kw} className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold">
                  {kw}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
            <h3 className="text-xs font-bold uppercase text-purple-700 mb-1 flex items-center gap-1.5">
              <BookCheck className="w-4 h-4" /> Short Revision Notes
            </h3>
            <p className="text-sm text-slate-800 leading-relaxed">{data.short_revision_notes}</p>
          </div>

          {data.exam_answers && (
            <div className="space-y-4 pt-2 border-t border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900">Exam Preparation Q&amp;A</h3>
              {['two_marks', 'four_marks', 'six_marks'].map((group) =>
                data.exam_answers[group]?.length ? (
                  <div key={group} className="space-y-2">
                    <p className="text-xs font-bold uppercase text-indigo-600">
                      {group.replace('_', ' ')}
                    </p>
                    {data.exam_answers[group].map((qa, i) => (
                      <div key={i} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <p className="text-sm font-bold text-slate-900">Q: {qa.q}</p>
                        <p className="text-sm text-slate-700 whitespace-pre-line">A: {qa.a}</p>
                      </div>
                    ))}
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function SectionList({ title, items, color }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
      <h3 className={`text-xs font-bold uppercase text-${color}-700 mb-2`}>{title}</h3>
      <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
