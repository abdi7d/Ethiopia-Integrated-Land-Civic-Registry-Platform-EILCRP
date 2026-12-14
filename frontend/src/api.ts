import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

// ── Request interceptor — attach Bearer token ─────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("la_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor — handle 401 globally ───────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network error — no response from server (offline, timeout, CORS, etc.)
    if (!error.response) {
      import('react-hot-toast').then(({ default: toast }) => {
        toast.error('Network error. Please check your connection.');
      });
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      // Token is invalid or expired — clear local state and redirect to login
      localStorage.removeItem("la_token");
      // Only redirect if not already on a login page
      if (!window.location.pathname.includes("login")) {
        window.location.href = "/la/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
