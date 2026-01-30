import { create } from 'zustand';
import { authAPI, registrationAPI, storesAPI } from '../services/api';

// Helper to get storage keys based on role
const getStorageKeys = (role) => {
  const prefix = role === 'admin' ? 'admin' : role === 'cashier' ? 'cashier' : 'owner';
  return {
    token: `${prefix}_token`,
    user: `${prefix}_user`,
    accessCode: `${prefix}_accessCode`,
  };
};

// Get current session from any role (check in order: admin, owner, cashier)
const getCurrentSession = () => {
  // Check admin first
  const adminToken = localStorage.getItem('admin_token');
  const adminUser = localStorage.getItem('admin_user');
  if (adminToken && adminUser) {
    return { token: adminToken, user: JSON.parse(adminUser), role: 'admin' };
  }
  
  // Check owner
  const ownerToken = localStorage.getItem('owner_token');
  const ownerUser = localStorage.getItem('owner_user');
  if (ownerToken && ownerUser) {
    const user = JSON.parse(ownerUser);
    const accessCode = localStorage.getItem('owner_accessCode');
    return { token: ownerToken, user, role: 'owner', accessCode };
  }
  
  // Check cashier
  const cashierToken = localStorage.getItem('cashier_token');
  const cashierUser = localStorage.getItem('cashier_user');
  if (cashierToken && cashierUser) {
    const user = JSON.parse(cashierUser);
    const accessCode = localStorage.getItem('cashier_accessCode');
    return { token: cashierToken, user, role: 'cashier', accessCode };
  }
  
  // Legacy support - check old keys
  const legacyToken = localStorage.getItem('token');
  const legacyUser = localStorage.getItem('user');
  if (legacyToken && legacyUser) {
    const user = JSON.parse(legacyUser);
    const accessCode = localStorage.getItem('accessCode');
    // Migrate to new keys
    const role = user.role || 'owner';
    const keys = getStorageKeys(role);
    localStorage.setItem(keys.token, legacyToken);
    localStorage.setItem(keys.user, legacyUser);
    if (accessCode) localStorage.setItem(keys.accessCode, accessCode);
    // Remove legacy keys
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('accessCode');
    return { token: legacyToken, user, role, accessCode };
  }
  
  return { token: null, user: null, role: null, accessCode: null };
};

// Initialize from storage
const initialSession = getCurrentSession();

const useAuthStore = create((set, get) => ({
  user: initialSession.user,
  token: initialSession.token,
  isAuthenticated: !!initialSession.token,
  accessCode: initialSession.accessCode || null,

  // Get session for a specific role (used by API interceptor)
  getSessionByRole: (role) => {
    const keys = getStorageKeys(role);
    const token = localStorage.getItem(keys.token);
    const userStr = localStorage.getItem(keys.user);
    return {
      token,
      user: userStr ? JSON.parse(userStr) : null,
    };
  },

  // Get token for current user's role
  getCurrentToken: () => {
    const state = get();
    if (!state.user?.role) return state.token;
    const keys = getStorageKeys(state.user.role);
    return localStorage.getItem(keys.token) || state.token;
  },

  login: async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { access_token, user, access_code } = response.data;

      const role = user.role || 'owner';
      const keys = getStorageKeys(role);

      localStorage.setItem(keys.token, access_token);
      localStorage.setItem(keys.user, JSON.stringify(user));
      if (access_code) {
        localStorage.setItem(keys.accessCode, access_code);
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

      const keys = getStorageKeys('owner');
      localStorage.setItem(keys.token, access_token);
      localStorage.setItem(keys.user, JSON.stringify(user));
      if (access_code) {
        localStorage.setItem(keys.accessCode, access_code);
      }

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code,
      });

      return { success: true, accessCode: access_code };
    } catch (error) {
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

      const keys = getStorageKeys('cashier');
      localStorage.setItem(keys.token, access_token);
      localStorage.setItem(keys.user, JSON.stringify(user));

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

      const keys = getStorageKeys('cashier');
      localStorage.setItem(keys.token, access_token);
      localStorage.setItem(keys.user, JSON.stringify(user));
      if (access_code) {
        localStorage.setItem(keys.accessCode, access_code);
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

      const keys = getStorageKeys('admin');
      localStorage.setItem(keys.token, access_token);
      localStorage.setItem(keys.user, JSON.stringify(user));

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
    const state = get();
    const role = state.user?.role;
    
    if (role) {
      // Only clear the current role's session
      const keys = getStorageKeys(role);
      localStorage.removeItem(keys.token);
      localStorage.removeItem(keys.user);
      localStorage.removeItem(keys.accessCode);
    } else {
      // Clear all sessions if role unknown
      ['admin', 'owner', 'cashier'].forEach(r => {
        const keys = getStorageKeys(r);
        localStorage.removeItem(keys.token);
        localStorage.removeItem(keys.user);
        localStorage.removeItem(keys.accessCode);
      });
    }

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      accessCode: null,
    });
  },

  // Switch to a different role's session (if logged in)
  switchToRole: (role) => {
    const keys = getStorageKeys(role);
    const token = localStorage.getItem(keys.token);
    const userStr = localStorage.getItem(keys.user);
    const accessCode = localStorage.getItem(keys.accessCode);
    
    if (token && userStr) {
      const user = JSON.parse(userStr);
      set({
        user,
        token,
        isAuthenticated: true,
        accessCode: accessCode || null,
      });
      return true;
    }
    return false;
  },

  updateUser: (user) => {
    const role = user.role || get().user?.role || 'owner';
    const keys = getStorageKeys(role);
    localStorage.setItem(keys.user, JSON.stringify(user));
    set({ user });
  },

  setAccessCode: (accessCode) => {
    const role = get().user?.role || 'owner';
    const keys = getStorageKeys(role);
    if (accessCode) {
      localStorage.setItem(keys.accessCode, accessCode);
    } else {
      localStorage.removeItem(keys.accessCode);
    }
    set({ accessCode });
  },

  refreshAccessCode: async (storeId = null) => {
    const state = get();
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
        const role = user?.role || 'owner';
        const keys = getStorageKeys(role);
        localStorage.setItem(keys.accessCode, newAccessCode);
        set({ accessCode: newAccessCode });
      }
      
      return { success: true, accessCode: newAccessCode };
    } catch (error) {
      throw error;
    }
  },
}));

export default useAuthStore;
