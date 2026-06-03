/**
 * apiClient.ts — HTTP client réel (Axios + JWT interceptors)
 * Remplace l'ancien apiClient.ts (simulation setTimeout)
 */

import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosError } from "axios";

// ─── Config ────────────────────────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "token";

// ─── Types ──────────────────────────────────────────────────────────────────
export type ApiError = {
  status: number;
  message: string;
  detail?: string;
};

// ─── Instance Axios ─────────────────────────────────────────────────────────
const instance: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

// ─── Request interceptor — ajoute le JWT ────────────────────────────────────
instance.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

// ─── Response interceptor — gestion erreurs globales ────────────────────────
instance.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ detail?: string; message?: string }>) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login") && !!localStorage.getItem(TOKEN_KEY)) {
      // Token expiré → logout propre ?? localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("role");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    const apiError: ApiError = {
      status: error.response?.status ?? 0,
      message:
        error.response?.data?.message ?? error.response?.data?.detail ?? error.message ?? "Unknown error",
      detail: error.response?.data?.detail,
    };

    return Promise.reject(apiError);
  }
);

// ─── Client public ───────────────────────────────────────────────────────────
export const apiClient = {
  get<T>(url: string, config?: AxiosRequestConfig) {
    return instance.get<T>(url, config).then((r) => r.data);
  },

  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return instance.post<T>(url, data, config).then((r) => r.data);
  },

  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return instance.patch<T>(url, data, config).then((r) => r.data);
  },

  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
    return instance.put<T>(url, data, config).then((r) => r.data);
  },

  delete<T>(url: string, config?: AxiosRequestConfig) {
    return instance.delete<T>(url, config).then((r) => r.data);
  },
};

export { BASE_URL };
