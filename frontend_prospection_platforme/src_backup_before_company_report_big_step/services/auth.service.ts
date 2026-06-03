import { apiClient } from "../api/apiClient";
import type { User } from "../types/User";
import { normalizeRole } from "../types/User";

const TOKEN_KEY = "token";
const ROLE_KEY = "role";
const USER_KEY = "user";

export type LoginInput = {
  email: string;
  password: string;
};

type BackendToken = {
  access_token: string;
  token_type?: "bearer" | string;
  expires_in?: number;
  user: {
    user_id?: string;
    id?: string;
    email: string;
    name?: string;
    role: string;
  };
};

export const authService = {
  async login(input: LoginInput): Promise<{ token: string; user: User }> {
    const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

    if (isDemoMode) {
      const role = input.email.toLowerCase().includes("admin")
        ? "ADMIN"
        : input.email.toLowerCase().includes("manager")
          ? "MANAGER"
          : "CONSULTANT";

      const user: User = {
        id: "u-demo",
        name: role === "ADMIN" ? "Admin Demo" : role === "MANAGER" ? "Manager Demo" : "Consultant Demo",
        email: input.email,
        role,
      };

      const token = "demo-token";
      authService._persist(token, user);
      return { token, user };
    }

    const res = await apiClient.post<BackendToken>("/auth/login", input);

    const user: User = {
      id: res.user.user_id ?? res.user.id ?? res.user.email,
      name: res.user.name ?? res.user.email.split("@")[0],
      email: res.user.email,
      role: normalizeRole(res.user.role),
    };

    authService._persist(res.access_token, user);
    return { token: res.access_token, user };
  },

  logout() {
    [TOKEN_KEY, ROLE_KEY, USER_KEY].forEach((key) => localStorage.removeItem(key));
  },

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getCurrentUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;

      const parsed = JSON.parse(raw) as User;
      return {
        ...parsed,
        role: normalizeRole(parsed.role),
      };
    } catch {
      return null;
    }
  },

  getCurrentRole() {
    const user = authService.getCurrentUser();
    return normalizeRole(user?.role ?? localStorage.getItem(ROLE_KEY));
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  },

  _persist(token: string, user: User) {
    const normalizedUser: User = {
      ...user,
      role: normalizeRole(user.role),
    };

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, normalizedUser.role);
    localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
  },
};
