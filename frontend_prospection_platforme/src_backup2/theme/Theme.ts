import { createTheme, alpha } from "@mui/material/styles";

// ── Design Tokens ────────────────────────────────────────────────────────────
const C = {
  // Base ?? bg0: "#080909",
  bg1: "#0d0e0f",
  bg2: "#111213",
  bg3: "#161718",
  bg4: "#1c1d1e",

  // Borders ?? border0: "rgba(255,255,255,0.04)",
  border1: "rgba(255,255,255,0.07)",
  border2: "rgba(255,255,255,0.11)",
  border3: "rgba(255,255,255,0.18)",

  // Text ?? text0: "#f5f5f5",
  text1: "#a8aaad",
  text2: "#6b6e73",
  text3: "#45484d",

  // Accent — Electric Indigo (Linear-inspired) ?? accent:   "#6366f1",
  accentLt: "#818cf8",
  accentDim: "rgba(99,102,241,0.12)",

  // Semantic ?? green:  "#16a34a",
  greenLt:"#22c55e",
  amber:  "#d97706",
  amberLt:"#f59e0b",
  red:    "#dc2626",
  redLt:  "#ef4444",
  blue:   "#2563eb",
  blueLt: "#3b82f6",
};

export { C };

export const theme = createTheme({
  palette: {
    mode: "dark",
    primary:   { main: C.accent, light: C.accentLt },
    secondary: { main: C.accentLt },
    error:     { main: C.red, light: C.redLt },
    warning:   { main: C.amber, light: C.amberLt },
    success:   { main: C.green, light: C.greenLt },
    background: {
      default: C.bg0,
      paper:   C.bg2,
    },
    text: {
      primary:   C.text0,
      secondary: C.text1,
      disabled:  C.text2,
    },
    divider: C.border1,
    action: {
      hover:    "rgba(255,255,255,0.04)",
      selected: "rgba(255,255,255,0.06)",
      focus:    "rgba(255,255,255,0.08)",
    },
  },

  shape: { borderRadius: 8 },

  typography: {
    fontFamily: [
      "Inter",
      "-apple-system",
      "BlinkMacSystemFont",
      "Segoe UI",
      "sans-serif",
    ].join(","),
    fontSize: 13,

    h1: { fontSize: "2rem",   fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.2 },
    h2: { fontSize: "1.5rem", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.3 },
    h3: { fontSize: "1.25rem",fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.4 },
    h4: { fontSize: "1.1rem", fontWeight: 600, letterSpacing: "-0.02em" },
    h5: { fontSize: "0.95rem",fontWeight: 600, letterSpacing: "-0.01em" },
    h6: { fontSize: "0.875rem",fontWeight: 600, letterSpacing: "-0.01em" },

    subtitle1: { fontSize: "0.8125rem", fontWeight: 500, color: C.text1 },
    subtitle2: { fontSize: "0.75rem",   fontWeight: 500, color: C.text2 },
    body1: { fontSize: "0.8125rem", lineHeight: 1.6 },
    body2: { fontSize: "0.75rem",   lineHeight: 1.6, color: C.text1 },
    caption: { fontSize: "0.6875rem", color: C.text2 },
    overline: {
      fontSize: "0.625rem",
      fontWeight: 600,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color: C.text2,
    },
    button: {
      textTransform: "none",
      fontWeight: 500,
      fontSize: "0.8125rem",
      letterSpacing: "-0.01em",
    },
  },

  components: {
    // ── Global ──────────────────────────────────────────────────────────────
    MuiCssBaseline: {
      styleOverrides: {
        "html, body, #root": { height: "100%", margin: 0 },
        body: {
          background: C.bg0,
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        // Thin scrollbars ?? "*::-webkit-scrollbar": { width: 6, height: 6 },
        "*::-webkit-scrollbar-track": { background: "transparent" },
        "*::-webkit-scrollbar-thumb": {
          background: C.border2,
          borderRadius: 999,
        },
        "*::-webkit-scrollbar-thumb:hover": { background: C.border3 },
        // Selection ?? "::selection": {
          background: alpha(C.accent, 0.25),
          color: C.text0,
        },
      },
    },

    // ── Paper / Card ─────────────────────────────────────────────────────────
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: C.bg2,
          border: `1px solid ${C.border1}`,
          borderRadius: 10,
        },
      },
    },

    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: C.bg2,
          border: `1px solid ${C.border1}`,
          borderRadius: 10,
          backgroundImage: "none",
          transition: "border-color 0.15s ease",
          "&:hover": { borderColor: C.border2 },
        },
      },
    },

    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: "16px",
          "&:last-child": { paddingBottom: "16px" },
        },
      },
    },

    // ── Button ───────────────────────────────────────────────────────────────
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 7,
          fontWeight: 500,
          fontSize: "0.8125rem",
          letterSpacing: "-0.01em",
          minHeight: 32,
          padding: "5px 12px",
          transition: "all 0.15s ease",
        },
        contained: {
          background: C.accent,
          color: "#fff",
          border: `1px solid ${alpha(C.accentLt, 0.3)}`,
          "&:hover": {
            background: "#5254cc",
            boxShadow: `0 0 0 3px ${alpha(C.accent, 0.2)}`,
          },
          "&:active": { transform: "scale(0.98)" },
        },
        outlined: {
          borderColor: C.border2,
          color: C.text0,
          "&:hover": {
            background: "rgba(255,255,255,0.04)",
            borderColor: C.border3,
          },
        },
        text: {
          color: C.text1,
          "&:hover": {
            background: "rgba(255,255,255,0.04)",
            color: C.text0,
          },
        },
        sizeSmall: {
          minHeight: 26,
          padding: "3px 8px",
          fontSize: "0.75rem",
          borderRadius: 6,
        },
        sizeLarge: {
          minHeight: 40,
          padding: "8px 20px",
          fontSize: "0.875rem",
        },
      },
    },

    // ── IconButton ───────────────────────────────────────────────────────────
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          padding: 6,
          color: C.text1,
          transition: "all 0.15s",
          "&:hover": { background: "rgba(255,255,255,0.06)", color: C.text0 },
        },
        sizeSmall: { padding: 4, borderRadius: 5 },
      },
    },

    // ── Chip ─────────────────────────────────────────────────────────────────
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 5,
          fontWeight: 500,
          fontSize: "0.6875rem",
          height: 22,
          letterSpacing: "0.01em",
        },
        sizeSmall: { height: 18, fontSize: "0.625rem" },
        colorDefault: {
          background: "rgba(255,255,255,0.06)",
          color: C.text1,
          border: `1px solid ${C.border2}`,
        },
        colorSuccess: {
          background: alpha(C.green, 0.12),
          color: C.greenLt,
          border: `1px solid ${alpha(C.green, 0.25)}`,
        },
        colorError: {
          background: alpha(C.red, 0.12),
          color: C.redLt,
          border: `1px solid ${alpha(C.red, 0.25)}`,
        },
        colorWarning: {
          background: alpha(C.amber, 0.12),
          color: C.amberLt,
          border: `1px solid ${alpha(C.amber, 0.25)}`,
        },
        colorPrimary: {
          background: alpha(C.accent, 0.14),
          color: C.accentLt,
          border: `1px solid ${alpha(C.accent, 0.25)}`,
        },
      },
    },

    // ── Text Field ───────────────────────────────────────────────────────────
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 7,
          fontSize: "0.8125rem",
          backgroundColor: C.bg1,
          transition: "all 0.15s",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: C.border2 },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: C.border3 },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: C.accent,
            borderWidth: 1,
          },
          "&.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(C.accent, 0.12)}` },
        },
        input: {
          padding: "8px 12px",
          color: C.text0,
          "&::placeholder": { color: C.text2, opacity: 1 },
        },
        inputSizeSmall: { padding: "5px 10px", fontSize: "0.75rem" },
      },
    },

    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          color: C.text2,
          "&.Mui-focused": { color: C.accentLt },
        },
      },
    },

    // ── Table ────────────────────────────────────────────────────────────────
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${C.border1}`,
          padding: "10px 14px",
          fontSize: "0.8125rem",
        },
        head: {
          fontWeight: 500,
          fontSize: "0.6875rem",
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: C.text2,
          background: C.bg1,
          borderBottom: `1px solid ${C.border2}`,
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background 0.1s",
          "&:hover": { background: "rgba(255,255,255,0.02)" },
        },
      },
    },

    // ── Divider ──────────────────────────────────────────────────────────────
    MuiDivider: {
      styleOverrides: { root: { borderColor: C.border1 } },
    },

    // ── Linear Progress ──────────────────────────────────────────────────────
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          height: 3,
          backgroundColor: "rgba(255,255,255,0.06)",
        },
        bar: { borderRadius: 999 },
        barColorPrimary: { background: C.accent },
      },
    },

    // ── Tooltip ──────────────────────────────────────────────────────────────
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          background: C.bg4,
          border: `1px solid ${C.border2}`,
          borderRadius: 6,
          fontSize: "0.6875rem",
          color: C.text0,
          padding: "5px 10px",
        },
        arrow: { color: C.bg4 },
      },
    },

    // ── Alert ────────────────────────────────────────────────────────────────
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontSize: "0.8125rem",
          border: "1px solid",
        },
        standardError: {
          background: alpha(C.red, 0.1),
          borderColor: alpha(C.red, 0.2),
          color: C.redLt,
        },
        standardWarning: {
          background: alpha(C.amber, 0.1),
          borderColor: alpha(C.amber, 0.2),
          color: C.amberLt,
        },
        standardSuccess: {
          background: alpha(C.green, 0.1),
          borderColor: alpha(C.green, 0.2),
          color: C.greenLt,
        },
        standardInfo: {
          background: alpha(C.accent, 0.1),
          borderColor: alpha(C.accent, 0.2),
          color: C.accentLt,
        },
      },
    },

    // ── List Item Button ─────────────────────────────────────────────────────
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          padding: "6px 8px",
          marginBottom: 1,
          transition: "all 0.12s",
          "&:hover": { background: "rgba(255,255,255,0.04)" },
          "&.Mui-selected": {
            background: alpha(C.accent, 0.1),
            "&:hover": { background: alpha(C.accent, 0.14) },
          },
        },
      },
    },

    MuiListItemIcon: {
      styleOverrides: {
        root: { minWidth: 32, color: C.text2 },
      },
    },

    // ── Menu ─────────────────────────────────────────────────────────────────
    MuiMenu: {
      styleOverrides: {
        paper: {
          background: C.bg3,
          border: `1px solid ${C.border2}`,
          borderRadius: 8,
          boxShadow: "0 8px 30px rgba(0,0,0,0.5)",
        },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          minHeight: 32,
          borderRadius: 5,
          margin: "2px 4px",
          padding: "5px 8px",
          "&:hover": { background: "rgba(255,255,255,0.05)" },
        },
      },
    },

    // ── Tab ──────────────────────────────────────────────────────────────────
    MuiTab: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          fontWeight: 400,
          textTransform: "none",
          letterSpacing: "-0.01em",
          minHeight: 38,
          padding: "6px 14px",
          color: C.text2,
          transition: "color 0.15s",
          "&.Mui-selected": { color: C.text0, fontWeight: 500 },
        },
      },
    },

    MuiTabs: {
      styleOverrides: {
        indicator: { height: 2, borderRadius: 999, background: C.accent },
      },
    },
  },
});
