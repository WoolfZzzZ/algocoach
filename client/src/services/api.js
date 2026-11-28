import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach authorization bearer token to every outgoing request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('algocoach_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept 401s to clear stale tokens
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('algocoach_token');
      localStorage.removeItem('algocoach_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

export const codeforcesApi = {
  connectHandle: (handle) => api.post('/codeforces/connect', { handle }),
  getProfile: () => api.get('/codeforces/profile'),
  syncSubmissions: () => api.post('/codeforces/sync'),
  getSubmissions: (params) => api.get('/codeforces/submissions', { params }),
};

export const analyticsApi = {
  getAnalytics: () => api.get('/analytics'),
  getTagAnalytics: () => api.get('/analytics/tags'),
  recomputeAnalytics: () => api.post('/analytics/compute'),
};

export const recommendationApi = {
  getDaily: () => api.get('/recommendations/daily'),
  getPractice: () => api.get('/recommendations/practice'),
  refresh: () => api.post('/recommendations/refresh'),
};

export const aiApi = {
  getInsights: () => api.get('/ai/insights'),
  explainProblem: (problemId) => api.post('/ai/explain-problem', { problemId }),
};

export default api;
