export function decodeJwtPayload<T = unknown>(token: string): T | null {
  try {
    const parts = token.split(".");
    const payload = parts[1];
    if (!payload) return null;

    // JWT uses base64url; convert to base64 for atob().
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);

    const json = atob(padded);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}
