export type AuthUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function getCurrentUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function logout(): void {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("user");
}
