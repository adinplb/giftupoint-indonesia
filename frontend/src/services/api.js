import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to get token based on current path/role
const getActiveToken = () => {
  const path = window.location.pathname;
  
  // Determine which role's token to use based on current path
  if (path.includes('/admin')) {
    return localStorage.getItem('admin_token');
  } else if (path.includes('/cashier')) {
    return localStorage.getItem('cashier_token');
  } else if (path.includes('/owner') || path.includes('/dashboard') || path.includes('/stores') || 
             path.includes('/customers') || path.includes('/transactions') || path.includes('/rewards') ||
             path.includes('/broadcasts') || path.includes('/billing')) {
    return localStorage.getItem('owner_token');
  }
  
  // Fallback: check all tokens (admin, owner, cashier in priority order)
  return localStorage.getItem('admin_token') || 
         localStorage.getItem('owner_token') || 
         localStorage.getItem('cashier_token') ||
         localStorage.getItem('token'); // Legacy support
};

// Helper to clear token for current role
const clearCurrentRoleSession = () => {
  const path = window.location.pathname;
  
  if (path.includes('/admin')) {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_accessCode');
  } else if (path.includes('/cashier')) {
    localStorage.removeItem('cashier_token');
    localStorage.removeItem('cashier_user');
    localStorage.removeItem('cashier_accessCode');
  } else {
    localStorage.removeItem('owner_token');
    localStorage.removeItem('owner_user');
    localStorage.removeItem('owner_accessCode');
  }
  // Also clear legacy keys
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('accessCode');
};

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = getActiveToken();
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
        clearCurrentRoleSession();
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

// Point Rules API
export const pointRulesAPI = {
  getAll: (params) => api.get('/point-rules', { params }),
  getOne: (id) => api.get(`/point-rules/${id}`),
  create: (data) => api.post('/point-rules', data),
  update: (id, data) => api.put(`/point-rules/${id}`, data),
  delete: (id) => api.delete(`/point-rules/${id}`),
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

// Broadcasts API
export const broadcastsAPI = {
  getAll: (params) => api.get('/broadcasts', { params }),
  getOne: (id) => api.get(`/broadcasts/${id}`),
  create: (data) => api.post('/broadcasts', data),
  sendTest: (data) => api.post('/broadcasts/test', data),
};

// WhatsApp API (UTILITY messages only)
export const whatsappAPI = {
  broadcastRewards: (data) => api.post('/whatsapp/broadcast-rewards', data),
  sendRewardToCustomer: (data) => api.post('/whatsapp/send-reward-to-customer', data),
  broadcastPointRule: (data) => api.post('/whatsapp/broadcast-point-rule', data),
  sendMultiMerchant: (data) => api.post('/whatsapp/send-multi-merchant', data),
  sendDeactivation: (data) => api.post('/whatsapp/send-deactivation', data),
};

export default api;
