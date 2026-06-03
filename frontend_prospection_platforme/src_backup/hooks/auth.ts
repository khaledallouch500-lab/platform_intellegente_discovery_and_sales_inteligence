import { useEffect, useState } from "react";
import type { User } from "../types/User";
import { authService } from "../services/auth.service";

export function useAuth() {
  const [user, setUser] = useState<User | null>(authService.getCurrentUser());
  const [token, setToken] = useState<string | null>(authService.getToken());

  useEffect(() => {
    // si besoin plus tard: sync cross-tab ?? setUser(authService.getCurrentUser());
    setToken(authService.getToken());
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    setUser(res.user);
    setToken(res.token);
    return res;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setToken(null);
  };

  return { user, token, isAuthed: !!token, login, logout };
}