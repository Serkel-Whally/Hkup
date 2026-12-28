const API_URL = "/backend";

export type AuthUser = { id: string; name?: string; email: string; phone?: string };
const AUTH_STORAGE_KEY = "cellulite_auth_user";

export type AuthSession = { user: AuthUser; token: string };

export function saveAuthSession(session: AuthSession) {
  if (typeof window !== "undefined") {
    // Persist display-only account data. The credential lives in an HttpOnly cookie.
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: session.user }));
    localStorage.removeItem("cellulite_auth");
    window.dispatchEvent(new Event("cellulite-auth-changed"));
  }
}

export function getAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) || localStorage.getItem("cellulite_auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.user) return null;
    // Migrate older browser sessions by discarding their JavaScript-readable token.
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: parsed.user }));
    localStorage.removeItem("cellulite_auth");
    return { user: parsed.user, token: "cookie-session" };
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem("cellulite_auth");
    window.dispatchEvent(new Event("cellulite-auth-changed"));
  }
}

export function authHeaders(): Record<string, string> {
  // Browser authentication is carried by the HttpOnly cookie, never an Authorization header.
  return {};
}

async function requestAuth(path: string, body: Record<string, string>) {
  const response = await fetch(`${API_URL}/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as { user: AuthUser };
}

export function login(body: { email: string; password: string }) {
  return requestAuth("login", body).then((result) => {
    saveAuthSession({ user: result.user, token: "cookie-session" });
    return result;
  });
}

export function register(body: { name: string; email: string; phone: string; password: string }) {
  return requestAuth("register", body).then((result) => {
    saveAuthSession({ user: result.user, token: "cookie-session" });
    return result;
  });
}


export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Unable to request a password reset.");
  return data as { message: string };
}

export async function completePasswordReset(token: string, password: string): Promise<{ message: string }> {
  const response = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ token, password }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Unable to reset your password.");
  return data as { message: string };
}


/**
 * Accept only same-origin destinations inside authenticated customer areas.
 * Prevents open redirects and loops back to login or other public pages.
 */
export function getSafeNextPath(candidate: string | null | undefined): string {
  if (!candidate || typeof window === "undefined") return "/dashboard";
  try {
    const destination = new URL(candidate, window.location.origin);
    if (destination.origin !== window.location.origin) return "/dashboard";
    const path = destination.pathname;
    const protectedRoots = [
      "/dashboard", "/checkout", "/payment", "/transactions",
      "/wallet", "/profile", "/settings", "/notifications",
    ];
    const allowed = protectedRoots.some((root) => path === root || path.startsWith(root + "/"));
    return allowed ? destination.pathname + destination.search + destination.hash : "/dashboard";
  } catch {
    return "/dashboard";
  }
}
