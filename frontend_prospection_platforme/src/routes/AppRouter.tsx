import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import NewDiscoveryMission from "../pages/NewDiscoveryMission";
import ProspectsList from "../pages/ProspectsList";
import ProspectDetails from "../pages/ProspectDetails";
import History from "../pages/History";
import PipelineMonitor from "../pages/PipelineMonitor";
import Ranking from "../pages/Ranking";
import Watchlist from "../pages/Watchlist";
import ScoringConfig from "../pages/ScoringConfig";

import Reports from "../pages/Reports";
import Tasks from "../pages/Tasks";
import Notifications from "../pages/Notifications";
import Campaigns from "../pages/Campaigns";
import Settings from "../pages/Settings";
import Inbox from "../pages/Inbox";
import Integrations from "../pages/Integrations";
import Team from "../pages/Team";
import Billing from "../pages/Billing";

import CompanyProfile from "../pages/CompanyProfile";
import CompanyReport from "../pages/CompanyReport";

import AdminSources from "../pages/AdminSources";
import AdminUsers from "../pages/AdminUsers";
import AdminJobs from "../pages/AdminJobs";
import AdminAudit from "../pages/AdminAudit";
import AdminRoles from "../pages/AdminRoles";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";

type LocalRole = "ADMIN" | "MANAGER" | "CONSULTANT";

function normalizeLocalRole(value: unknown): LocalRole {
  const role = String(value ?? "").trim().toLowerCase();

  if (role === "admin") return "ADMIN";
  if (role === "manager") return "MANAGER";
  return "CONSULTANT";
}

function getLocalRole(): LocalRole {
  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { role?: unknown };
      return normalizeLocalRole(parsed.role);
    }
  } catch {
    // Ignore malformed localStorage user payload.
  }

  return normalizeLocalRole(localStorage.getItem("role"));
}

function RequireRole({
  roles,
  children,
}: {
  roles: LocalRole[];
  children: React.ReactNode;
}) {
  const role = getLocalRole();

  if (!roles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ✅ Public */}
        <Route path="/login" element={<Login />} />

        {/* ✅ Protected */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            {/* Core */}
            <Route path="/new-discovery" element={<NewDiscoveryMission />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/prospects" element={<ProspectsList />} />
            <Route path="/prospects/:id" element={<ProspectDetails />} />
            <Route path="/history" element={<History />} />
            <Route path="/pipeline-monitor" element={<RequireRole roles={["ADMIN", "MANAGER"]}><PipelineMonitor /></RequireRole>} />
            <Route path="/ranking" element={<RequireRole roles={["ADMIN", "MANAGER"]}><Ranking /></RequireRole>} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/scoring-config" element={<RequireRole roles={["ADMIN", "MANAGER"]}><ScoringConfig /></RequireRole>} />

            {/* Pro pages */}
            <Route path="/reports" element={<Reports />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/integrations" element={<RequireRole roles={["ADMIN"]}><Integrations /></RequireRole>} />
            <Route path="/team" element={<RequireRole roles={["ADMIN", "MANAGER"]}><Team /></RequireRole>} />
            <Route path="/billing" element={<RequireRole roles={["ADMIN"]}><Billing /></RequireRole>} />

            {/* ✅ Company intelligence */}
            <Route path="/company" element={<CompanyProfile />} />

            {/* ✅ Company Report (post-pipeline Médaillon) */}
            {/* Route par company_id : /company/d8dabbee-4d84.../report */}
            <Route path="/company/:id/report" element={<CompanyReport />} />
            {/* Route par nom : /company/report?name=Salesforce */}
            <Route path="/company/report" element={<CompanyReport />} />

            {/* Admin only */}
            <Route element={<RoleRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin/sources" element={<AdminSources />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/jobs" element={<AdminJobs />} />
              <Route path="/admin/audit" element={<AdminAudit />} />
              <Route path="/admin/roles" element={<AdminRoles />} />
            </Route>
          </Route>
        </Route>

        {/* ✅ Default routing */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}




