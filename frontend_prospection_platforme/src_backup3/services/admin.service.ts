/**
 * admin.service.ts — Endpoints admin (users, audit, sources)
 */

import { apiClient } from "../api/apiClient";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "SALES";
  createdAt: string;
  lastLogin?: string;
  active: boolean;
};

export type AuditLog = {
  id: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  timestamp: string;
  ip?: string;
};

export const adminService = {
  async listUsers(): Promise<AdminUser[]> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return _demoUsers();
    return apiClient.get<AdminUser[]>("/admin/users");
  },

  async updateUser(id: string, data: Partial<AdminUser>): Promise<AdminUser> {
    return apiClient.patch<AdminUser>(`/admin/users/${id}`, data);
  },

  async listAuditLogs(params?: { limit?: number; offset?: number }): Promise<AuditLog[]> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return _demoAuditLogs();
    return apiClient.get<AuditLog[]>("/admin/audit", { params });
  },

  async getStats(): Promise<{ totalJobs: number; successRate: number; avgDuration: number }> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return { totalJobs: 48, successRate: 87, avgDuration: 324 };
    return apiClient.get("/admin/stats");
  },
};

function _demoUsers(): Promise<AdminUser[]> {
  return Promise.resolve([
    { id: "u1", name: "Khaled Admin", email: "admin@confoline.com", role: "ADMIN", createdAt: "2025-01-01", active: true },
    { id: "u2", name: "Sales Rep 1", email: "sales1@confoline.com", role: "SALES", createdAt: "2025-02-01", lastLogin: "2026-03-01", active: true },
    { id: "u3", name: "Sales Rep 2", email: "sales2@confoline.com", role: "SALES", createdAt: "2025-03-01", active: false },
  ]);
}

function _demoAuditLogs(): Promise<AuditLog[]> {
  return Promise.resolve([
    { id: "a1", userId: "u2", userName: "Sales Rep 1", action: "CREATE_JOB", resource: "ovhcloud.com", timestamp: "2026-03-01T10:00:00Z", ip: "192.168.1.1" },
    { id: "a2", userId: "u1", userName: "Khaled Admin", action: "UPDATE_USER", resource: "u3", timestamp: "2026-03-01T11:00:00Z" },
    { id: "a3", userId: "u2", userName: "Sales Rep 1", action: "VIEW_PROSPECT", resource: "p1", timestamp: "2026-03-01T12:00:00Z" },
  ]);
}
