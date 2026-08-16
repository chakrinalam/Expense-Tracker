import axios from 'axios';

// Resolve API base URL cleanly
let envUrl = import.meta.env.VITE_API_URL || '/api';

if (envUrl.startsWith('http') && !envUrl.endsWith('/api') && !envUrl.endsWith('/api/')) {
  envUrl = `${envUrl.replace(/\/+$/, '')}/api`;
}

// Ensure baseURL ends with a slash so relative endpoints attach properly
const baseURL = envUrl.endsWith('/') ? envUrl : `${envUrl}/`;

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach token & sanitize leading slashes from URLs
api.interceptors.request.use((config) => {
  if (config.url && config.url.startsWith('/')) {
    config.url = config.url.substring(1);
  }

  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401 unauthenticated globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
