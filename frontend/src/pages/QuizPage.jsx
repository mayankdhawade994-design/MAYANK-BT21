import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, HelpCircle, Sparkles, XCircle } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

export default function QuizPage() {
  const [topic, setTopic] = useState('Machine Learning & RAG');
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(6);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submittedResult, setSubmittedResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getDocuments().then(setDocuments).catch(() => {});
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setSubmittedResult(null);
    setAnswers({});
    try {
      const res = await api.generateQuiz({
        topic,
        document_id: selectedDocId ? Number(selectedDocId) : null,
        difficulty,
        question_count: Number(questionCount),
      });
      setQuiz(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGenerate();
  }, []);

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    let score = 0;
    quiz.questions.forEach((q) => {
      const userAns = (answers[q.id] || '').trim().toLowerCase();
      const correct = q.correct_answer.trim().toLowerCase();
      if (q.type === 'mcq' || q.type === 'true_false') {
        if (userAns === correct) score += 1;
      } else if (q.type === 'fill_blank') {
        if (userAns && (correct.includes(userAns) || userAns.includes(correct))) score += 1;
      } else {
        // Short answer / interview: credit if student wrote a meaningful response
        if (userAns.length >= 12) score += 1;
      }
    });

    const saved = await api.submitQuiz({
      topic: quiz.topic,
      difficulty: quiz.difficulty,
      total_questions: quiz.questions.length,
      score,
    });
    setSubmittedResult(saved);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <form onSubmit={handleGenerate} className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <HelpCircle className="w-6 h-6 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">AI Quiz Generator</h1>
            <p className="text-xs text-slate-500">
              Practice MCQs, True/False, Fill in the blanks, Short-answer &amp; Technical Interview questions
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">From Notes</label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-indigo-500"
            >
              <option value="">All Notes / General</option>
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.original_filename}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-indigo-500"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Questions:</span>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              <option value={5}>5</option>
              <option value={6}>6</option>
              <option value={8}>8</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-indigo-700 hover:to-purple-700 transition"
          >
            <Sparkles className="w-4 h-4" /> Generate Quiz
          </button>
        </div>
      </form>

      {loading ? (
        <div className="bg-white rounded-2xl border border-indigo-100 p-8">
          <StudyingLoader message="Generating personalized quiz questions..." />
        </div>
      ) : quiz ? (
        <div className="space-y-4">
          {submittedResult && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Award className="w-10 h-10 text-amber-300" />
                <div>
                  <h2 className="text-xl font-extrabold">
                    Total Score: {submittedResult.score} / {submittedResult.total_questions} ({submittedResult.percentage}%)
                  </h2>
                  <p className="text-xs text-emerald-100">
                    {submittedResult.percentage >= 80
                      ? 'Performance Analysis: Excellent mastery! Ready for exam and interview questions.'
                      : submittedResult.percentage >= 50
                      ? 'Performance Analysis: Good foundation. Review the explanations below to boost accuracy.'
                      : 'Performance Analysis: Keep practicing! Try Smart Revision Points before retaking.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {quiz.questions.map((q, idx) => {
            const userAns = answers[q.id] || '';
            const isObj = q.type === 'mcq' || q.type === 'true_false';
            const isCorrect =
              submittedResult &&
              (isObj
                ? userAns.trim().toLowerCase() === q.correct_answer.trim().toLowerCase()
                : userAns.trim().length > 0);

            return (
              <div key={q.id} className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                    Q{idx + 1} • {q.type.replace('_', ' ')}
                  </span>
                  {submittedResult && (
                    <span className={`inline-flex items-center gap-1 text-xs font-bold ${isCorrect ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      {isCorrect ? 'Correct' : 'Review'}
                    </span>
                  )}
                </div>

                <p className="font-bold text-slate-900 text-sm">{q.question}</p>

                {q.options ? (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-sm cursor-pointer transition ${
                          userAns === opt
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={opt}
                          checked={userAns === opt}
                          disabled={Boolean(submittedResult)}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={2}
                    value={userAns}
                    disabled={Boolean(submittedResult)}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder="Type your answer here..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
                  />
                )}

                {submittedResult && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <p className="font-bold text-emerald-700">Correct Answer: {q.correct_answer}</p>
                    <p className="text-slate-600">Explanation: {q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}

          {!submittedResult && (
            <div className="flex justify-end">
              <button
                onClick={handleSubmitQuiz}
                className="px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-lg hover:from-emerald-700 hover:to-teal-700 transition"
              >
                Submit Quiz &amp; View Analysis
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
