import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";
import { USER_ACCOUNT_STATUS, USER_ROLES } from "@/config/app.config";
import type { getAuthContext } from "@/lib/auth/auth";
import { User } from "@/models";

/**
 * Generates normalized E.164, digits-only, and BD local (01XXXXXXXXX)
 * variants for matching phone numbers stored in legacy or E.164 formats.
 */
export function phoneLookupVariants(e164: string): string[] {
  const digits = e164.replace(/\D/g, "");
  const variants = new Set<string>([e164, digits]);
  if (digits.startsWith("8801") && digits.length === 13) {
    variants.add(`0${digits.slice(3)}`);
  }
  return Array.from(variants);
}

/** Signs a Better Auth session token using HMAC-SHA256. */
export function signSessionToken(token: string, secret: string): string {
  const sig = crypto
    .createHmac("sha256", secret)
    .update(token)
    .digest("base64");
  return `${token}.${sig}`;
}

/** Attaches the Better Auth session cookie onto a JSON response. */
export function setAuthSessionCookie(
  response: NextResponse,
  request: NextRequest,
  sessionToken: string,
  ctx: Awaited<ReturnType<typeof getAuthContext>>,
): void {
  const cookieDef = ctx.authCookies.sessionToken;
  const signedValue = signSessionToken(sessionToken, ctx.secret);
  const rawSameSite = String(cookieDef.attributes?.sameSite || "lax").toLowerCase();
  const sameSite =
    rawSameSite === "strict" || rawSameSite === "none" ? rawSameSite : "lax";

  response.cookies.set(cookieDef.name, signedValue, {
    httpOnly: cookieDef.attributes?.httpOnly ?? true,
    sameSite,
    secure:
      cookieDef.attributes?.secure ?? request.nextUrl.protocol === "https:",
    path: cookieDef.attributes?.path ?? "/",
    maxAge: cookieDef.attributes?.maxAge ?? 60 * 60 * 24 * 7,
  });
}

/** Creates a customer user document for phone-based sign-up / OTP login. */
export async function createPhoneCustomerUser(params: {
  name?: string;
  phone: string;
}) {
  const digits = params.phone.replace(/\D/g, "");
  const cleanName = params.name?.trim() || `Customer ${digits.slice(-4)}`;
  const created = await User.create({
    name: cleanName,
    email: `${digits}@phone.puremartbd.local`,
    phone: params.phone,
    role: USER_ROLES.CUSTOMER,
    roles: [USER_ROLES.CUSTOMER],
    status: USER_ACCOUNT_STATUS.ACTIVE,
    emailVerified: true,
    emailVerifiedAt: new Date(),
  });
  return created.toObject();
}
