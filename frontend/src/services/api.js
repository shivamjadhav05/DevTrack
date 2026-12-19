import axios from "axios";

const TOKEN_KEY = "devtrack_token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Fired when the server rejects our token (expired, invalid, user deleted).
// AuthProvider listens for it and logs the user out.
export const UNAUTHORIZED_EVENT = "devtrack:unauthorized";

// Production: VITE_API_URL is the deployed backend's address (e.g.
// https://devtrack-api.onrender.com). Development: leave it unset and "/api"
// is forwarded to the local backend by the Vite dev server (vite.config.js).
const API_ORIGIN = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  headers: { "Content-Type": "application/json" },
});

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on a request that carried a token means the session is over
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

// Turns an API error into { message, fields } for showing in forms
export function getApiError(error, fallback = "Something went wrong. Please try again.") {
  if (!error.response) {
    return { message: "Cannot reach the server. Is the backend running?", fields: {} };
  }
  const data = error.response.data || {};
  return { message: data.message || fallback, fields: data.errors || {} };
}

export default api;
