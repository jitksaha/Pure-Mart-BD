import { USER_ROLES } from "@/config/app.config";

/** Extracts the hostname (lowercase, without port) from a Host header or URL. */
export function extractHostname(hostOrUrl?: string | null): string {
  const raw = (hostOrUrl || "").trim().toLowerCase();
  if (!raw) return "";
  try {
    if (raw.includes("://")) {
      return new URL(raw).hostname.toLowerCase();
    }
  } catch {
    // Fall through to host:port split.
  }
  return raw.split(":")[0] || "";
}

/** Reads the incoming Host header, preferring x-forwarded-host behind Nginx/CDN. */
export function getRequestHost(headers?: Headers | null): string {
  if (!headers) return "";
  const forwarded = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwarded || headers.get("host")?.trim() || "";
}

/** True when the request targets the dedicated `adminconsole.<domain>` host. */
export function isAdminConsoleHost(hostOrUrl?: string | null): boolean {
  const hostname = extractHostname(hostOrUrl);
  return hostname.startsWith("adminconsole.");
}

/** True for local loopback hosts where local dev/testing runs without subdomain split. */
export function isLoopbackHost(hostOrUrl?: string | null): boolean {
  const hostname = extractHostname(hostOrUrl);
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

/** True for privileged console operators (Admin, Staff, Seller). */
export function isPrivilegedConsoleRole(
  role?: string | null,
  roles?: string[] | null,
): boolean {
  const privileged = new Set<string>([
    USER_ROLES.ADMIN,
    USER_ROLES.STAFF,
    USER_ROLES.SELLER,
  ]);
  if (role && privileged.has(role)) return true;
  return Array.isArray(roles) && roles.some((r) => privileged.has(r));
}
