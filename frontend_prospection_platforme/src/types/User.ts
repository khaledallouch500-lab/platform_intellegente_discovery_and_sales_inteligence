export type Role = "ADMIN" | "MANAGER" | "CONSULTANT";

export type BackendRole =
  | "admin"
  | "manager"
  | "commercial"
  | "consultant"
  | "sales"
  | "analyst"
  | string;

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  CONSULTANT: "Consultant",
};

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  ADMIN: [
    "read",
    "write",
    "delete",
    "admin",
    "run_discovery",
    "view_report",
    "manage_users",
    "manage_roles",
    "view_audit",
    "manage_sources",
    "view_pipeline",
    "manage_settings",
  ],

  MANAGER: [
    "read",
    "write",
    "run_discovery",
    "view_report",
    "view_pipeline",
    "view_team",
    "assign_tasks",
  ],

  CONSULTANT: [
    "read",
    "run_discovery",
    "view_report",
    "view_pipeline",
    "manage_own_tasks",
    "manage_own_watchlist",
  ],
};

export function normalizeRole(role?: BackendRole | null): Role {
  const value = String(role ?? "").trim().toLowerCase();

  if (value === "admin") return "ADMIN";
  if (value === "manager") return "MANAGER";

  // Backend/current legacy names for the consultant role
  if (
    value === "commercial" ||
    value === "consultant" ||
    value === "sales" ||
    value === "analyst"
  ) {
    return "CONSULTANT";
  }

  return "CONSULTANT";
}

export function hasPermission(role: Role, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccess(role: Role, permissions: string[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}
