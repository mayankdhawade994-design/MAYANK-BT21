const API_BASE = import.meta.env.VITE_API_URL || '';

export function getAuthToken() {
  return localStorage.getItem('smartlearn_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('smartlearn_token', token);
  } else {
    localStorage.removeItem('smartlearn_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data.detail || data.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  register: (payload) => apiRequest('/api/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/api/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/api/me'),

  uploadDocuments: (formData) => apiRequest('/api/upload', { method: 'POST', body: formData }),
  getDocuments: () => apiRequest('/api/documents'),
  deleteDocument: (id) => apiRequest(`/api/documents/${id}`, { method: 'DELETE' }),

  chat: (payload) => apiRequest('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getChatHistory: () => apiRequest('/api/chat/history'),

  explainWord: (payload) => apiRequest('/api/explain-word', { method: 'POST', body: JSON.stringify(payload) }),
  getVocabulary: () => apiRequest('/api/vocabulary'),
  saveVocabulary: (payload) => apiRequest('/api/vocabulary', { method: 'POST', body: JSON.stringify(payload) }),

  generateMindMap: (payload) => apiRequest('/api/generate-mindmap', { method: 'POST', body: JSON.stringify(payload) }),
  generateSmartPoints: (payload) => apiRequest('/api/generate-smart-points', { method: 'POST', body: JSON.stringify(payload) }),
  generateQuiz: (payload) => apiRequest('/api/generate-quiz', { method: 'POST', body: JSON.stringify(payload) }),
  submitQuiz: (payload) => apiRequest('/api/quiz/submit', { method: 'POST', body: JSON.stringify(payload) }),

  getCatalog: () => apiRequest('/api/learning/catalog'),
  getProgress: () => apiRequest('/api/progress'),
  markProgress: (payload) => apiRequest('/api/progress', { method: 'POST', body: JSON.stringify(payload) }),
  getBookmarks: () => apiRequest('/api/bookmarks'),
  createBookmark: (payload) => apiRequest('/api/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBookmark: (id) => apiRequest(`/api/bookmarks/${id}`, { method: 'DELETE' }),
};
