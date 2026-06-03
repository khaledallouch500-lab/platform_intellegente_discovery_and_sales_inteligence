import React from "react";
import { Box } from "@mui/material";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function MainLayout() {
  return (
    <Box
      className="cf-app-shell"
      sx={{ display: "flex", minHeight: "100vh", background: "#F8FAFC" }}
    >
      <Sidebar />

      <Box
      className="cf-main-column"
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <Topbar />

        <Box
      className="cf-page-stage"
          sx={{ flex: 1, p: 3, overflowY: "auto", minHeight: "calc(100vh - 56px)", background: "#F8FAFC" }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

