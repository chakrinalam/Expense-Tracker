import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
};

export const transactionService = {
  getAll: (params) => api.get('/transactions', { params }),
  getCategories: () => api.get('/transactions/categories'),
  create: (data) => api.post('/transactions', data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

export const budgetService = {
  getAll: (params) => api.get('/budgets', { params }),
  getHistory: (params) => api.get('/budgets/history', { params }),
  create: (data) => api.post('/budgets', data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  delete: (id) => api.delete(`/budgets/${id}`),
};

export const analyticsService = {
  getSummary: (params) => api.get('/analytics/summary', { params }),
  getCategories: (params) => api.get('/analytics/categories', { params }),
  getMonthly: () => api.get('/analytics/monthly'),
  getTrend: (params) => api.get('/analytics/trend', { params }),
  getPeople: () => api.get('/analytics/people'),
};

export const peopleService = {
  getAll: (params) => api.get('/people', { params }),
  getById: (id, params) => api.get(`/people/${id}`, { params }),
  create: (data) => api.post('/people', data),
  update: (id, data) => api.put(`/people/${id}`, data),
  delete: (id, force = false) => api.delete(`/people/${id}${force ? '?force=true' : ''}`),
  createLending: (data) => api.post('/people/lending', data),
  updateLending: (id, data) => api.put(`/people/lending/${id}`, data),
  deleteLending: (id) => api.delete(`/people/lending/${id}`),
  createBorrowing: (data) => api.post('/people/borrowing', data),
  updateBorrowing: (id, data) => api.put(`/people/borrowing/${id}`, data),
  deleteBorrowing: (id) => api.delete(`/people/borrowing/${id}`),
  createRepayment: (data) => api.post('/people/repayments', data),
  updateRepayment: (id, data) => api.put(`/people/repayments/${id}`, data),
  deleteRepayment: (id) => api.delete(`/people/repayments/${id}`),
  getAuditLogs: (params) => api.get('/people/audit', { params }),
};

export const recurringService = {
  getAll: () => api.get('/recurring'),
  create: (data) => api.post('/recurring', data),
  update: (id, data) => api.put(`/recurring/${id}`, data),
  toggle: (id) => api.patch(`/recurring/${id}/toggle`),
  delete: (id) => api.delete(`/recurring/${id}`),
  processDue: () => api.post('/recurring/process'),
};

export const reportsService = {
  getSummary: (params) => api.get('/reports/summary', { params }),
  exportCsv: (params) => api.get('/reports/export/csv', { params, responseType: 'blob' }),
};

export const userService = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/password', data),
};

export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getAnalytics: () => api.get('/admin/analytics'),
};
