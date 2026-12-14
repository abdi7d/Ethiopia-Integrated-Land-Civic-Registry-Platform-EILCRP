import { create } from "zustand";
import { publicAuthApi } from "../api/public/auth";

interface PublicAuthState {
  token: string | null;
  isAuthenticated: boolean;
  setToken: (token: string) => void;
  logout: () => Promise<void>;
}

/**
 * Zustand Store for Public (Citizen) Authentication State.
 *
 * STRICT RULES:
 * - Only reads/writes 'user_token' in localStorage. NEVER touches 'la_token'.
 * - Only auth token/status goes here. User profile data is managed by TanStack Query.
 */
export const usePublicAuthStore = create<PublicAuthState>((set) => ({
  token: localStorage.getItem("user_token") || null,
  isAuthenticated: !!localStorage.getItem("user_token"),

  setToken: (token: string) => {
    localStorage.setItem("user_token", token);
    set({ token, isAuthenticated: true });
  },

  logout: async () => {
    // Only clears local state — the hook's mutationFn handles the API call
    localStorage.removeItem("user_token");
    set({ token: null, isAuthenticated: false });
  },
}));
