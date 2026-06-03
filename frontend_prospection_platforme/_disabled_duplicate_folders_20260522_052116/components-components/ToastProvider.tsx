import React from "react";
import { Snackbar, Alert } from "@mui/material";

type ToastSeverity = "success" | "info" | "warning" | "error";

type ToastContextValue = {
  toast: (message: string, severity?: ToastSeverity) => void;
};

const ToastContext = React.createContext<ToastContextValue>({
  toast: () => undefined,
});

export function useToast() {
  return React.useContext(ToastContext);
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [severity, setSeverity] = React.useState<ToastSeverity>("info");

  const toast = React.useCallback((nextMessage: string, nextSeverity: ToastSeverity = "info") => {
    setMessage(nextMessage);
    setSeverity(nextSeverity);
    setOpen(true);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      <Snackbar
        open={open}
        autoHideDuration={3500}
        onClose={() => setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setOpen(false)}
          severity={severity}
          variant="filled"
          sx={{ width: "100%", borderRadius: 2, fontWeight: 700 }}
        >
          {message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}
