import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshRequest = null;
const sessionEndpoints = [
  "/auth/login",
  "/auth/register",
  "/auth/logout",
  "/auth/refresh",
  "/auth/forgot-password",
  "/auth/reset-password/",
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const url = request?.url || "";
    const shouldRefresh = error.response?.status === 401 &&
      request &&
      !request._retry &&
      !sessionEndpoints.some((endpoint) => url.includes(endpoint));

    if (!shouldRefresh) return Promise.reject(error);

    request._retry = true;
    try {
      if (!refreshRequest) {
        refreshRequest = axios.post(
          `${api.defaults.baseURL.replace(/\/+$/, "")}/auth/refresh`,
          {},
          { withCredentials: true }
        ).finally(() => {
          refreshRequest = null;
        });
      }
      await refreshRequest;
      return api(request);
    } catch {
      return Promise.reject(error);
    }
  }
);

export default api;