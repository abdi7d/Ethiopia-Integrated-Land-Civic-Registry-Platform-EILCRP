import axios from "axios";

const apiPortal = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

// ── Request interceptor — attach Bearer token ────────────────────────────────
// Reads from the new portal_auth_context store (Sprint 6A) with fallback to
// the legacy propertyToken key for backward compatibility.
apiPortal.interceptors.request.use((config) => {
  let token: string | null = null;

  // Try new store first (portal_auth_context JSON object)
  try {
    const raw = localStorage.getItem('portal_auth_context');
    if (raw) {
      const ctx = JSON.parse(raw);
      token = ctx.token ?? null;
    }
  } catch {
    // ignore parse errors
  }

  // Fallback to legacy key
  if (!token) {
    token = localStorage.getItem('propertyToken');
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor — handle 401 globally ───────────────────────────
apiPortal.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network error — no response from server (offline, timeout, CORS, etc.)
    if (!error.response) {
      console.error('Network error:', error.message);
      import('react-hot-toast').then(({ default: toast }) => {
        toast.error('Network error. Please check your connection.');
      });
      return Promise.reject(error);
    }

    console.error('API Portal Error:', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.response?.data?.message,
    });

    // Don't redirect on 401 - let the component handle it
    // This allows the usePortalAuth hook to properly handle auth errors
    return Promise.reject(error);
  }
);

export default apiPortal;
