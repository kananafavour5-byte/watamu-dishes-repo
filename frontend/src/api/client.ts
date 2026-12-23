import axios from "axios";

export const SESSION_EXPIRED_EVENT = "watamu:session-expired";

export const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("watamu_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // A 401 from /auth/login just means a wrong password, not an expired session.
    if (err.response?.status === 401 && err.config?.url !== "/auth/login") {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(err);
  }
);
