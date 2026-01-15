import { create } from 'zustand';
import { authAPI, registrationAPI, storesAPI } from '../services/api';

const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('user')) || null,
  token: localStorage.getItem('token') || null,
  isAuthenticated: !!localStorage.getItem('token'),
  accessCode: localStorage.getItem('accessCode') || null,

  login: async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { access_token, user, access_code } = response.data;

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));
      if (access_code) {
        localStorage.setItem('accessCode', access_code);
      }

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code || null,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Login failed',
      };
    }
  },

  registerOwner: async (data) => {
    try {
      const response = await registrationAPI.registerOwner(data);
      const { access_token, user_id, store_id, access_code } = response.data;

      // Format phone number to 62xxx format
      const formatPhone = (phone) => {
        if (!phone) return '';
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
        if (cleaned.startsWith('62')) return cleaned;
        return '62' + cleaned;
      };

      const user = {
        user_id: user_id,
        id: user_id,
        email: data.email,
        full_name: data.full_name,
        role: 'owner',
        store_id: store_id,
        store_name: data.coffee_shop_name,
        whatsapp_number: formatPhone(data.whatsapp_number),
      };

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code,
      });

      return { success: true, accessCode: access_code };
    } catch (error) {
      console.error('Owner registration error:', error);
      return {
        success: false,
        error: error.response?.data?.detail || 'Registration failed',
      };
    }
  },

  registerCashier: async (data) => {
    try {
      const response = await registrationAPI.registerCashier(data);
      const { access_token, user_id, store_id, owner_id } = response.data;

      const user = {
        id: user_id,
        full_name: data.full_name,
        role: 'cashier',
        store_id: store_id,
        owner_id: owner_id,
      };

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        token: access_token,
        isAuthenticated: true,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Registration failed',
      };
    }
  },

  loginCashierByToken: async (accessCode) => {
    try {
      const response = await registrationAPI.loginCashierByToken(accessCode);
      const { access_token, user, access_code } = response.data;

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));
      if (access_code) {
        localStorage.setItem('accessCode', access_code);
      }

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code || null,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Token tidak valid',
      };
    }
  },

  loginAdmin: async (data) => {
    try {
      const response = await registrationAPI.loginAdmin(data);
      const { access_token, user_id, full_name, role } = response.data;

      const user = {
        id: user_id,
        full_name: full_name,
        email: data.email,
        role: role,
      };

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));

      set({
        user,
        token: access_token,
        isAuthenticated: true,
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Admin login failed',
      };
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      accessCode: null,
    });
  },

  updateUser: (user) => {
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },

  setAccessCode: (accessCode) => {
    if (accessCode) {
      localStorage.setItem('accessCode', accessCode);
    } else {
      localStorage.removeItem('accessCode');
    }
    set({ accessCode });
  },

  refreshAccessCode: async (storeId = null) => {
    const state = useAuthStore.getState();
    const user = state.user;
    
    // Use provided storeId or fall back to user's store_id
    const targetStoreId = storeId || user?.store_id;
    
    if (!targetStoreId) {
      throw new Error('No store found');
    }

    try {
      const response = await storesAPI.regenerateAccessCode(targetStoreId);
      const newAccessCode = response.data?.access_code;
      
      if (newAccessCode) {
        localStorage.setItem('accessCode', newAccessCode);
        set({ accessCode: newAccessCode });
      }
      
      return { success: true, accessCode: newAccessCode };
    } catch (error) {
      console.error('Failed to regenerate access code:', error);
      throw error;
    }
  },
}));

export default useAuthStore;
