import axios from "axios";

/**
 * Dedicated Axios instance for public (citizen) API calls.
 *
 * STRICT RULE: This instance reads ONLY 'user_token' from localStorage.
 * It NEVER touches 'la_token' (admin token).
 * On 401 it redirects to /login, NOT /la/login.
 */
const publicApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

// ── Request interceptor — attach public user Bearer token ─────────────────
publicApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("user_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor — handle 401 for public users ───────────────────
publicApi.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network error — no response from server (offline, timeout, CORS, etc.)
    if (!error.response) {
      import('react-hot-toast').then(({ default: toast }) => {
        toast.error('Network error. Please check your connection.');
      });
      return Promise.reject(error);
    }

    const isLogoutRequest = error.config?.url?.includes("/auth/logout");

    if (error.response?.status === 401 && !isLogoutRequest) {
      // Token is invalid or expired — clear public session and redirect to public login
      localStorage.removeItem("user_token");
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default publicApi;
