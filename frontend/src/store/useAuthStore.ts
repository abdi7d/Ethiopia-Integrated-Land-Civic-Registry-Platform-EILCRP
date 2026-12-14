import { create } from 'zustand';
import { authApi } from '../api/auth';

interface AuthState {
  token: string | null;
  isAuthenticated: boolean;
  setToken: (token: string) => void;
  logout: () => Promise<void>;
}

/**
 * Zustand Store for Authentication State.
 * STRICT RULE: Only auth token/status goes here.
 * User profile data is managed by TanStack Query.
 */
export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('la_token') || null,
  isAuthenticated: !!localStorage.getItem('la_token'),

  setToken: (token: string) => {
    localStorage.setItem('la_token', token);
    set({ token, isAuthenticated: true });
  },

  logout: async () => {
    // Revoke token on the server (best-effort — clear local state regardless)
    try {
      await authApi.logout();
    } catch {
      // Token may already be invalid — proceed with local logout
    }
    localStorage.removeItem('la_token');
    set({ token: null, isAuthenticated: false });
  },
}));
