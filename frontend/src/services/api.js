import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
// Uses sessionStorage (per-tab isolated sessions)
api.interceptors.request.use(
  (config) => {
    // Get token from sessionStorage (per-tab session)
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only redirect on 401 if NOT on login page (login errors should stay on page)
    if (error.response?.status === 401) {
      const isLoginPage = window.location.pathname === '/login' || window.location.pathname === '/';
      const isLoginRequest = error.config?.url?.includes('/auth/login') || 
                             error.config?.url?.includes('/registration/login-cashier');
      
      // Don't redirect if it's a login request or already on login page
      if (!isLoginPage && !isLoginRequest) {
        // Clear sessionStorage (per-tab session)
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, new_password: newPassword }),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Registration API (no login required)
export const registrationAPI = {
  registerOwner: (data) => api.post('/registration/owner', data),
  registerCashier: (data) => api.post('/registration/cashier', data),
  loginAdmin: (data) => api.post('/registration/admin', data),
  loginCashierByToken: (accessCode) => api.post('/registration/login-cashier', null, {
    params: { access_code: accessCode }
  }),
  verifyEmail: (token) => api.get('/registration/verify-email', { params: { token } }),
  resendVerification: (email) => api.post('/registration/resend-verification', { email }),
  uploadPaymentProof: (userId, data) => api.post(`/registration/owner/${userId}/payment-proof`, data),
  // Admin: registration payment approval queue (paid-plan signups awaiting proof verification)
  getPendingPayments: (statusFilter = 'paid') => api.get('/registration/admin/pending-payments', { params: { status: statusFilter } }),
  verifyPendingPayment: (paymentId) => api.post(`/registration/admin/pending-payments/${paymentId}/verify`),
  rejectPendingPayment: (paymentId, reason) => api.post(`/registration/admin/pending-payments/${paymentId}/reject`, null, { params: { reason } }),
};

// Stores API
export const storesAPI = {
  getAll: () => api.get('/stores'),
  getOne: (id) => api.get(`/stores/${id}`),
  create: (data) => api.post('/stores', data),
  update: (id, data) => api.put(`/stores/${id}`, data),
  delete: (id) => api.delete(`/stores/${id}`),
  regenerateAccessCode: (id) => api.post(`/stores/${id}/regenerate-access-code`),
  uploadImage: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/stores/${id}/upload-image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  deleteImage: (id) => api.delete(`/stores/${id}/image`),
};

// Customers API
export const customersAPI = {
  getAll: (params) => api.get('/customers', { params }),
  getOne: (id) => api.get(`/customers/${id}`),
  create: (data) => api.post('/customers', data),
  update: (id, data) => api.put(`/customers/${id}`, data),
  delete: (id) => api.delete(`/customers/${id}`),
  searchByWhatsApp: (whatsappNumber) => api.get(`/customers/search/by-whatsapp?whatsapp_number=${whatsappNumber}`),
  getPointsBreakdown: (id) => api.get(`/customers/${id}/points-breakdown`),
};

// Transactions API
export const transactionsAPI = {
  getAll: (params) => api.get('/transactions', { params }),
  getOne: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post('/transactions', data),
  createManual: (data) => api.post('/transactions/manual', data),
  getCustomerHistory: (customerId, params) => api.get(`/transactions/customer/${customerId}/history`, { params }),
};

// Rewards API
export const rewardsAPI = {
  getAll: (params) => api.get('/rewards', { params }),
  getOne: (id) => api.get(`/rewards/${id}`),
  create: (data) => api.post('/rewards', data),
  update: (id, data) => api.put(`/rewards/${id}`, data),
  delete: (id) => api.delete(`/rewards/${id}`),
};

// Point Rules API (Read-Only)
export const pointRulesAPI = {
  getAll: (params) => api.get('/point-rules', { params }),
};

// Redemptions API
export const redemptionsAPI = {
  getAll: (params) => api.get('/rewards/redemptions', { params }),
  getOne: (id) => api.get(`/rewards/redemptions/${id}`),
  create: (data) => api.post('/rewards/redemptions', data),
  createPending: (data) => api.post('/rewards/redemptions/pending', data),
  // Validate - backend returns 200 with { success, error, data } to avoid browser console errors
  validate: (data) => api.post('/rewards/redemptions/validate', data).then(response => response.data),
  getByCustomer: (customerId) => api.get(`/rewards/redemptions/customer/${customerId}`),
  updateStatus: (id, data) => api.put(`/rewards/redemptions/${id}`, data),
};

// WhatsApp API (UTILITY messages only)
export const whatsappAPI = {
  sendRewardToCustomer: (data) => api.post('/whatsapp/send-reward-to-customer', data),
  sendMultiMerchant: (data) => api.post('/whatsapp/send-multi-merchant', data),
  sendDeactivation: (data) => api.post('/whatsapp/send-deactivation', data),
};

// Survey API (Pre-registration survey)
export const surveyAPI = {
  submit: (data) => api.post('/survey', data),
};

// Quota / Token Billing API (replaces the legacy 5%-fee billing model)
export const quotaAPI = {
  getPlans: () => api.get('/quota/plans'),
  getBalance: () => api.get('/quota/owner/balance'),
  getLedger: (params) => api.get('/quota/owner/ledger', { params }),
  createTopup: (data) => api.post('/quota/owner/topup', data),
  uploadTopupProof: (topupId, data) => api.post(`/quota/owner/topup/${topupId}/payment-proof`, data),
  getOwnerTopups: () => api.get('/quota/owner/topups'),
  // Admin
  adminGetMerchants: () => api.get('/quota/admin/merchants'),
  adminGetDashboardSummary: () => api.get('/quota/admin/dashboard-summary'),
  adminGetOwnerBalance: (ownerId) => api.get(`/quota/admin/owner/${ownerId}/balance`),
  adminAdjustQuota: (ownerId, data) => api.post(`/quota/admin/owner/${ownerId}/adjust`, data),
  // Admin: quota top-up verification queue (existing merchants re-topping-up, separate from
  // registrationAPI's pending-payments queue which covers first-time paid registrations only)
  adminGetTopups: (statusFilter = 'paid') => api.get('/quota/admin/topups', { params: { status: statusFilter } }),
  adminVerifyTopup: (topupId) => api.post(`/quota/admin/topups/${topupId}/verify`),
  adminRejectTopup: (topupId, reason) => api.post(`/quota/admin/topups/${topupId}/reject`, null, { params: { reason } }),
};

// Analytics API — Business Health Score & verified data export (Primadona/Enterprise)
export const analyticsAPI = {
  getHealthScore: () => api.get('/analytics/owner/health-score'),
  exportBusinessSummary: () => api.post('/analytics/owner/export/business-summary', null, { responseType: 'blob' }),
  // Public, no-auth — verifies a Business Summary PDF's export_id
  verifyExport: (exportId) => api.get(`/verify/${exportId}`),
};

export default api;
