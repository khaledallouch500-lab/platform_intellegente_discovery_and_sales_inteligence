import React, { createContext, useContext, useMemo, useState } from "react";
import { Alert, Snackbar } from "@mui/material";

type ToastType = "success" | "info" | "warning" | "error";
type ToastCtx = { toast: (msg: string, type?: ToastType) => void };

const Ctx = createContext<ToastCtx | null>(null);

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast must be used inside ToastProvider");
  return v;
}

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [type, setType] = useState<ToastType>("success");

  const api = useMemo(
    () => ({
      toast: (m: string, t: ToastType = "success") => {
        setMsg(m);
        setType(t);
        setOpen(true);
      },
    }),
    []
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <Snackbar open={open} autoHideDuration={2500} onClose={() => setOpen(false)}>
        <Alert variant="filled" severity={type} onClose={() => setOpen(false)}>
          {msg}
        </Alert>
      </Snackbar>
    </Ctx.Provider>
  );
}