import "./styles/confoline-theme.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { theme } from "./Theme";
import ToastProvider from "./components/ToastProvider";
import AppRouter from "./routes/AppRouter";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
);









import "./styles/confoline-premium-theme.css";
