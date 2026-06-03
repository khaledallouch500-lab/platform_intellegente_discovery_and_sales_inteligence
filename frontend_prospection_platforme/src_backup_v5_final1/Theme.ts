import { createTheme, alpha } from "@mui/material/styles";

export const V = {
  bg0: "#FFFFFF",
  bg1: "#F7F7FB",
  bg2: "#F1F0FA",
  bg3: "#EDE9FE",

  border0: "rgba(109,40,217,0.06)",
  border1: "rgba(109,40,217,0.10)",
  border2: "rgba(109,40,217,0.18)",

  violet900: "#2D0B6B",
  violet700: "#4C1D95",
  violet600: "#5B21B6",
  violet500: "#6D28D9",
  violet400: "#7C3AED",
  violet300: "#8B5CF6",
  violet100: "#DDD6FE",
  violet50: "#F5F3FF",

  text0: "#0F0A1E",
  text1: "#30284E",
  text2: "#6B5F9E",
  text3: "#9B91C4",

  hot: "#DC2626",
  hotBg: "#FEF2F2",
  hotBorder: "#FECACA",

  warm: "#D97706",
  warmBg: "#FFF7ED",
  warmBorder: "#FED7AA",

  cold: "#2563EB",
  coldBg: "#EFF6FF",
  coldBorder: "#BFDBFE",

  green: "#059669",
  greenBg: "#D1FAE5",
};

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: V.violet500,
      light: V.violet300,
      dark: V.violet700,
    },
    secondary: {
      main: V.violet300,
    },
    background: {
      default: V.bg1,
      paper: V.bg0,
    },
    text: {
      primary: V.text0,
      secondary: V.text2,
    },
    divider: V.border1,
    success: { main: V.green },
    warning: { main: V.warm },
    error: { main: V.hot },
  },

  shape: {
    borderRadius: 12,
  },

  typography: {
    fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif",
    fontSize: 13,
    h1: { fontWeight: 800, letterSpacing: "-0.045em", color: V.text0 },
    h2: { fontWeight: 800, letterSpacing: "-0.035em", color: V.text0 },
    h3: { fontWeight: 700, letterSpacing: "-0.03em", color: V.text0 },
    h4: { fontWeight: 700, letterSpacing: "-0.025em", color: V.text0 },
    h5: { fontWeight: 700, letterSpacing: "-0.02em", color: V.text0 },
    h6: { fontWeight: 700, letterSpacing: "-0.015em", color: V.text0 },
    body1: { color: V.text1, lineHeight: 1.65 },
    body2: { color: V.text2, lineHeight: 1.6 },
    button: { textTransform: "none", fontWeight: 700 },
    overline: {
      fontSize: "0.66rem",
      fontWeight: 800,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: V.text3,
    },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          background:
            "radial-gradient(circle at top left, rgba(109,40,217,0.08), transparent 28%), #F7F7FB",
          WebkitFontSmoothing: "antialiased",
        },
        "*::-webkit-scrollbar": { width: 5, height: 5 },
        "*::-webkit-scrollbarTrack": { background: "transparent" },
        "*::-webkit-scrollbar-thumb": {
          background: "rgba(109,40,217,0.22)",
          borderRadius: 999,
        },
        "::selection": {
          background: alpha(V.violet500, 0.15),
          color: V.violet700,
        },
      },
    },

    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: V.bg0,
          border: `1px solid ${V.border1}`,
          borderRadius: 14,
          boxShadow:
            "0 1px 2px rgba(15,10,30,0.04), 0 10px 30px rgba(109,40,217,0.06)",
        },
      },
    },

    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: V.bg0,
          border: `1px solid ${V.border1}`,
          borderRadius: 14,
          boxShadow:
            "0 1px 2px rgba(15,10,30,0.04), 0 10px 30px rgba(109,40,217,0.06)",
          transition: "all 180ms cubic-bezier(0.4,0,0.2,1)",
          "&:hover": {
            transform: "translateY(-1px)",
            borderColor: V.border2,
            boxShadow:
              "0 8px 28px rgba(109,40,217,0.10), 0 2px 8px rgba(15,10,30,0.05)",
          },
        },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 10,
          minHeight: 36,
          padding: "7px 15px",
          fontSize: "0.82rem",
          transition: "all 160ms cubic-bezier(0.4,0,0.2,1)",
        },
        contained: {
          color: "#FFFFFF",
          background: `linear-gradient(135deg, ${V.violet600}, ${V.violet400})`,
          border: `1px solid ${V.violet600}`,
          boxShadow: `0 8px 20px ${alpha(V.violet500, 0.25)}`,
          "&:hover": {
            background: `linear-gradient(135deg, ${V.violet700}, ${V.violet500})`,
            boxShadow: `0 12px 28px ${alpha(V.violet500, 0.34)}`,
            transform: "translateY(-1px)",
          },
        },
        outlined: {
          borderColor: V.border2,
          color: V.violet600,
          backgroundColor: V.violet50,
          "&:hover": {
            borderColor: V.violet300,
            backgroundColor: alpha(V.violet500, 0.08),
          },
        },
        text: {
          color: V.text2,
          "&:hover": {
            color: V.violet600,
            backgroundColor: V.bg2,
          },
        },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: "#FFFFFF",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: V.border1,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: V.border2,
          },
          "&.Mui-focused": {
            boxShadow: `0 0 0 4px ${alpha(V.violet500, 0.10)}`,
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: V.violet400,
          },
        },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${V.border0}`,
          color: V.text1,
          padding: "12px 14px",
        },
        head: {
          backgroundColor: V.bg1,
          color: V.text3,
          fontSize: "0.68rem",
          fontWeight: 800,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background 120ms",
          "&:hover": {
            backgroundColor: V.bg2,
          },
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 800,
          fontSize: "0.68rem",
          height: 24,
          border: `1px solid ${V.border1}`,
        },
        colorPrimary: {
          backgroundColor: V.violet50,
          color: V.violet600,
          borderColor: V.violet100,
        },
        colorSuccess: {
          backgroundColor: V.greenBg,
          color: "#065F46",
        },
        colorWarning: {
          backgroundColor: V.warmBg,
          color: "#92400E",
          borderColor: V.warmBorder,
        },
        colorError: {
          backgroundColor: V.hotBg,
          color: "#991B1B",
          borderColor: V.hotBorder,
        },
        colorInfo: {
          backgroundColor: V.coldBg,
          color: V.cold,
          borderColor: V.coldBorder,
        },
      },
    },

    MuiTabs: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${V.border1}`,
        },
        indicator: {
          height: 2,
          borderRadius: 999,
          background: `linear-gradient(90deg, ${V.violet600}, ${V.violet300})`,
        },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          color: V.text3,
          "&.Mui-selected": {
            color: V.violet600,
          },
        },
      },
    },
  },
});
