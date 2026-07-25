import { create } from 'zustand';
import { authAPI, registrationAPI, storesAPI } from '../services/api';

// =============================================================================
// SESSION STORAGE HYBRID APPROACH
// =============================================================================
// - sessionStorage: Active session (per-tab isolated, lost on tab close)
// - localStorage: Persistent "remember me" data (shared across tabs)
// 
// This allows multiple tabs to have different sessions (owner in tab1, cashier in tab2)
// while still supporting quick re-login from localStorage if tab has no session.
// =============================================================================

// Helper functions for storage management
const storage = {
  // Get from sessionStorage first, fallback to localStorage for initial load
  getSession: () => {
    const sessionUser = sessionStorage.getItem('user');
    const sessionToken = sessionStorage.getItem('token');
    
    // If session exists, use it
    if (sessionToken && sessionUser) {
      return {
        user: JSON.parse(sessionUser),
        token: sessionToken,
        accessCode: sessionStorage.getItem('accessCode') || null,
      };
    }
    
    // No session in this tab - start fresh (don't auto-load from localStorage)
    // User must login again in this tab
    return { user: null, token: null, accessCode: null };
  },
  
  // Save to sessionStorage (current tab) + optionally localStorage (remember me)
  saveSession: (token, user, accessCode = null, rememberMe = true) => {
    // Always save to sessionStorage (per-tab)
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
    if (accessCode) {
      sessionStorage.setItem('accessCode', accessCode);
    }
    
    // Optionally save to localStorage for "remember me" / quick re-login
    // Note: We save with role prefix to allow multiple saved credentials
    if (rememberMe) {
      const role = user.role || 'user';
      localStorage.setItem(`lastLogin_${role}`, JSON.stringify({
        token,
        user,
        accessCode,
        timestamp: Date.now(),
      }));
    }
  },
  
  // Clear current session
  clearSession: () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('accessCode');
    // Note: We don't clear localStorage - that's for "remember me"
  },
  
  // Clear all saved logins (full logout)
  clearAll: () => {
    sessionStorage.clear();
    localStorage.removeItem('lastLogin_owner');
    localStorage.removeItem('lastLogin_cashier');
    localStorage.removeItem('lastLogin_admin');
    localStorage.removeItem('accessCode');
  },
  
  // Get saved login for quick re-login (optional feature)
  getSavedLogin: (role) => {
    const saved = localStorage.getItem(`lastLogin_${role}`);
    if (saved) {
      const data = JSON.parse(saved);
      // Check if saved login is less than 7 days old
      if (Date.now() - data.timestamp < 7 * 24 * 60 * 60 * 1000) {
        return data;
      }
      // Expired, remove it
      localStorage.removeItem(`lastLogin_${role}`);
    }
    return null;
  },
};

// Initialize from session storage
const initialSession = storage.getSession();

const useAuthStore = create((set) => ({
  user: initialSession.user,
  token: initialSession.token,
  isAuthenticated: !!initialSession.token,
  accessCode: initialSession.accessCode,

  login: async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { access_token, user, access_code } = response.data;

      // Save to sessionStorage (per-tab) + localStorage (remember me)
      storage.saveSession(access_token, user, access_code, true);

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
      const { access_token, user_id, store_id, access_code, payment_verification_required } = response.data;

      // Paid-plan signups: no access_token yet, login stays blocked until an admin
      // verifies the uploaded payment proof. Caller (RegistrationModal) is responsible
      // for uploading the proof using user_id, then showing the "check your email /
      // wait for admin approval" message — no session is created here.
      if (payment_verification_required || !access_token) {
        return { success: true, userId: user_id, storeId: store_id, accessCode: access_code, paymentVerificationRequired: true };
      }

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

      // Save to sessionStorage (per-tab) + localStorage (remember me)
      storage.saveSession(access_token, user, access_code, true);

      set({
        user,
        token: access_token,
        isAuthenticated: true,
        accessCode: access_code,
      });

      return { success: true, accessCode: access_code, paymentVerificationRequired: false };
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

      // Save to sessionStorage (per-tab) + localStorage (remember me)
      storage.saveSession(access_token, user, null, true);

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

      // Save to sessionStorage (per-tab) + localStorage (remember me)
      storage.saveSession(access_token, user, access_code, true);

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

      // Save to sessionStorage (per-tab) + localStorage (remember me)
      storage.saveSession(access_token, user, null, true);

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
    // Clear current tab's session only
    storage.clearSession();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      accessCode: null,
    });
  },
  
  // Full logout - clears all saved sessions across all tabs
  logoutAll: () => {
    storage.clearAll();

    set({
      user: null,
      token: null,
      isAuthenticated: false,
      accessCode: null,
    });
  },

  updateUser: (user) => {
    // Update in sessionStorage
    sessionStorage.setItem('user', JSON.stringify(user));
    
    // Also update in localStorage if exists
    const role = user.role || 'user';
    const saved = localStorage.getItem(`lastLogin_${role}`);
    if (saved) {
      const data = JSON.parse(saved);
      data.user = user;
      localStorage.setItem(`lastLogin_${role}`, JSON.stringify(data));
    }
    
    set({ user });
  },

  setAccessCode: (accessCode) => {
    if (accessCode) {
      sessionStorage.setItem('accessCode', accessCode);
    } else {
      sessionStorage.removeItem('accessCode');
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
        sessionStorage.setItem('accessCode', newAccessCode);
        set({ accessCode: newAccessCode });
      }
      
      return { success: true, accessCode: newAccessCode };
    } catch (error) {
      throw error;
    }
  },
  
  // Quick re-login from saved credentials (optional feature)
  restoreSession: (role) => {
    const saved = storage.getSavedLogin(role);
    if (saved) {
      storage.saveSession(saved.token, saved.user, saved.accessCode, false);
      set({
        user: saved.user,
        token: saved.token,
        isAuthenticated: true,
        accessCode: saved.accessCode,
      });
      return true;
    }
    return false;
  },
  
  // Check if there's a saved login for a role
  hasSavedLogin: (role) => {
    return !!storage.getSavedLogin(role);
  },
}));

export default useAuthStore;
