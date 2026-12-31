import { NextRequest, NextResponse } from "next/server";
import { getSettings } from "@/models";
import { defaultLocale, isValidLocale } from "@/config/i18n.config";
import { appBaseUrl } from "@/lib/app-url";
import { normalizeShortOrderCode } from "@/lib/orders/short-tracking-link";

/**
 * GET /t/[code]
 * Ultra-short order tracking link (e.g. /t/ORD000008).
 * Redirects directly to the storefront tracking page with the order prefilled.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const cleanCode = normalizeShortOrderCode(decodeURIComponent(code || ""));

  let targetLocale = defaultLocale;
  try {
    const settings = await getSettings();
    const configured = settings.general?.defaultLanguage;
    if (configured && isValidLocale(configured)) {
      targetLocale = configured;
    }
  } catch {
    // Fall back to defaultLocale if settings are unavailable.
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const baseOrigin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : appBaseUrl() || request.url;

  const target = new URL(`/${targetLocale}/track-order`, baseOrigin);
  if (cleanCode) {
    target.searchParams.set("orderNumber", cleanCode);
  }
  return NextResponse.redirect(target, 307);
}
