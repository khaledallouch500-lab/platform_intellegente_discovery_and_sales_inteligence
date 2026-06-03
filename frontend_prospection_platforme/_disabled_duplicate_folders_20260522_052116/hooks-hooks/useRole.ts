import { useMemo } from "react";
import type { Role } from "../types/User";
import { hasPermission, canAccess, ROLE_PERMISSIONS, normalizeRole } from "../types/User";

export function useRole() {
  const role = normalizeRole(localStorage.getItem("role"));

  return useMemo(
    () => ({
      role,

      is: (target: Role) => role === target,

      isAdmin: role === "ADMIN",
      isManager: role === "MANAGER",
      isConsultant: role === "CONSULTANT",

      can: (permission: string) => hasPermission(role, permission),
      canAny: (permissions: string[]) => canAccess(role, permissions),

      permissions: ROLE_PERMISSIONS[role] ?? [],
    }),
    [role]
  );
}
