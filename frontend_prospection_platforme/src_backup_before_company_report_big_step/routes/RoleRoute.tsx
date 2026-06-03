import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import type { Role } from "../types/User";
import { normalizeRole } from "../types/User";

export default function RoleRoute({ allowedRoles }: { allowedRoles: Role[] }) {
  const role = normalizeRole(localStorage.getItem("role"));

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
