import axios from 'axios';

export const TOKEN_KEY = 'resumeiq_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
});

// Attach the login token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  // Keep a header that was set on purpose (logout sends its token this way).
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says the token is no longer valid, clear it and go to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const onAuthRoute = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !onAuthRoute && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. Please try again.';
  }
  if (!error?.response) {
    return 'Cannot reach the server. Start the backend, then try again.';
  }
  return error.response.data?.message || fallback;
}

// A file download needs the login token, so the file is fetched here and
// then handed to the browser (a plain link could not send the token).
async function downloadFile(path, params, fallbackName) {
  let response;
  try {
    response = await api.get(path, { params, responseType: 'blob', timeout: 60000 });
  } catch (error) {
    // Because a file was requested, an error also arrives as a file.
    // Turn it back into { message } so the page can show what went wrong.
    if (error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        error.response.data = {};
      }
    }
    throw error;
  }
  const match = /filename="([^"]+)"/.exec(response.headers['content-disposition'] || '');
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = match ? match[1] : fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const analysisApi = {
  list: () => api.get('/analysis').then((response) => response.data.analyses),
  get: (id) => api.get(`/analysis/${id}`).then((response) => response.data.analysis),
  remove: (id) => api.delete(`/analysis/${id}`),
  // Sends a job description file (PDF or DOCX) and gets its text back.
  extractText: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/analysis/extract-text', formData, { timeout: 60000 }).then((response) => response.data.text);
  },
  // Asks Gemini again for a report that has no AI feedback yet.
  retryAi: (id) => api.post(`/analysis/${id}/ai`, null, { timeout: 60000 }).then((response) => response.data.analysis),
  // Resume editor: one-click suggestions for the text in the editor
  editSuggestions: (id, text) => api.post(`/analysis/${id}/resume/suggestions`, { text }).then((response) => response.data),
  applyEdit: (id, text, suggestionId) => api.post(`/analysis/${id}/resume/apply`, { text, suggestionId }).then((response) => response.data),
  // Resume editor
  getResume: (id) => api.get(`/analysis/${id}/resume`).then((response) => response.data),
  updateResume: (id, text) => api.put(`/analysis/${id}/resume`, { text }).then((response) => response.data),
  downloadResumePdf: (id, template = 'classic') => downloadFile(`/analysis/${id}/resume/pdf`, { template }, 'resume-updated.pdf'),
  downloadResumeDocx: (id, template = 'classic') => downloadFile(`/analysis/${id}/resume/docx`, { template }, 'resume-updated.docx'),
  // Saves the edited resume as a new analysis (version 2, 3...) against the same job.
  reanalyse: (id) => api.post(`/analysis/${id}/reanalyse`, null, { timeout: 90000 }).then((response) => response.data.analysis),
  // Text extraction plus the Gemini call can take a while, so allow 90 seconds.
  create: (formData) => api.post('/analysis', formData, { timeout: 90000 }).then((response) => response.data.analysis),
};

export default api;
