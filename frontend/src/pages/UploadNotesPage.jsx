import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, FileUp, Trash2, UploadCloud } from 'lucide-react';
import { api } from '../api/client';
import StudyingLoader from '../components/StudyingLoader';

export default function UploadNotesPage() {
  const [files, setFiles] = useState([]);
  const [subject, setSubject] = useState('AI & Machine Learning');
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchDocs = () => {
    api.getDocuments().then(setDocuments).catch(() => {});
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleFilesSelected = (fileList) => {
    const picked = Array.from(fileList || []);
    setFiles(picked);
    setError('');
    setSuccess('');
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files.length) {
      setError('Please select or drop at least one PDF, DOCX, or TXT file.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const formData = new FormData();
      formData.append('subject', subject);
      files.forEach((f) => formData.append('files', f));
      const uploaded = await api.uploadDocuments(formData);
      setSuccess(`Processed ${uploaded.length} document(s) into semantic vector chunks!`);
      setFiles([]);
      fetchDocs();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await api.deleteDocument(id);
    fetchDocs();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <FileUp className="w-6 h-6 text-indigo-600" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Upload Study Notes (PDF, DOCX, TXT)</h1>
            <p className="text-xs text-slate-500">
              Notes are extracted, chunked, embedded, and stored privately in your personal FAISS vector index
            </p>
          </div>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Subject / Folder</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Deep Learning, Python, DBMS"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition ${
              dragActive ? 'border-indigo-600 bg-indigo-50' : 'border-indigo-200 bg-slate-50/70'
            }`}
          >
            <UploadCloud className="w-10 h-10 text-indigo-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-800">Drag &amp; drop multiple PDF, DOCX, or TXT files here</p>
            <p className="text-xs text-slate-500 mt-1 mb-4">Or click below to browse from your computer</p>
            <label className="inline-block px-5 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 font-bold text-xs cursor-pointer hover:bg-indigo-50 shadow-sm">
              Choose Files
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </label>

            {files.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {files.map((f, i) => (
                  <span key={i} className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold">
                    {f.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}
          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {success}
            </div>
          )}

          {uploading ? (
            <StudyingLoader message="Extracting text, splitting into chunks, and indexing embeddings in FAISS..." />
          ) : (
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm hover:from-indigo-700 hover:to-purple-700 transition shadow-sm"
            >
              Upload &amp; Process Notes
            </button>
          )}
        </form>
      </div>

      {/* Uploaded Documents List */}
      <div className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">My Uploaded Notes ({documents.length})</h2>
        {documents.length === 0 ? (
          <p className="text-sm text-slate-500">No documents uploaded yet. Upload your first study note above!</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div key={doc.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate" title={doc.original_filename}>
                      {doc.original_filename}
                    </p>
                    <p className="text-xs text-indigo-600 font-semibold">{doc.subject}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {doc.file_type.toUpperCase()} • {doc.page_count} page(s) • {doc.chunk_count} chunks
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                  <span className="text-[11px] font-bold uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    {doc.status}
                  </span>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
