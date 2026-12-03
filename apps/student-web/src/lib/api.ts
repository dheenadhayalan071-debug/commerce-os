function getApiBase(): string {
  // Server-side (Vercel Functions): use the injected `BACKEND_URL` service binding.
  if (typeof window === "undefined" && process.env.BACKEND_URL) {
    return new URL("/api/v1", process.env.BACKEND_URL).toString().replace(/\/$/, "");
  }
  // Browser-side: use relative path routed by vercel.json (prod) or next.config.ts (local dev).
  return "/api/v1";
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("commerce_os_token");
}

export function setToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("commerce_os_token", token);
  }
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${getApiBase()}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "API request failed");
  }
  return res.json();
}
