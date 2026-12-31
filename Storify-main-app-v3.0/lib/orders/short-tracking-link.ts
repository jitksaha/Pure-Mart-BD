/**
 * Builds ultra-short order tracking paths and URLs (`/t/<orderNumber>`),
 * shared by SMS templates, the `/t/[code]` redirector, and admin order views.
 */

export function normalizeShortOrderCode(orderNumber: string): string {
  return orderNumber.trim().replace(/^#+/, "");
}

export function buildShortTrackingPath(orderNumber: string): string {
  const clean = normalizeShortOrderCode(orderNumber);
  return `/t/${encodeURIComponent(clean)}`;
}

export function buildShortTrackingUrl(
  orderNumber: string,
  baseUrl?: string,
): string {
  const path = buildShortTrackingPath(orderNumber);
  const rawBase =
    baseUrl?.trim() ||
    (typeof window !== "undefined" ? window.location.origin : "") ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "";
  const cleanBase = rawBase.replace(/\/+$/, "");
  return cleanBase ? `${cleanBase}${path}` : path;
}
