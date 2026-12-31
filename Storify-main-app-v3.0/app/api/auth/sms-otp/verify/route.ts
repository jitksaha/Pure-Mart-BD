import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import { USER_ACCOUNT_STATUS } from "@/config/app.config";
import {
  getRequestHost,
  isAdminConsoleHost,
  isLoopbackHost,
  isPrivilegedConsoleRole,
} from "@/lib/auth/admin-host";
import { connectDB } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/auth";
import {
  createPhoneCustomerUser,
  phoneLookupVariants,
  setAuthSessionCookie,
} from "@/lib/auth/phone-auth";
import { SmsOtp, User, getSettings } from "@/models";
import { SMS_OTP_MAX_ATTEMPTS, hashSmsOtp } from "@/models/sms-otp.model";
import { normalizePhoneNumber } from "@/lib/sms/phone";

const VerifyOtpSchema = z.object({
  phone: z.string().trim().min(6).max(30),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP code."),
  name: z.string().trim().min(2).max(100).optional(),
});

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = VerifyOtpSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ||
            "Invalid phone number or 6-digit OTP code.",
        },
        { status: 400 },
      );
    }

    await connectDB();
    const settings = await getSettings();
    const phone = normalizePhoneNumber(parsed.data.phone, {
      defaultCountry:
        settings.sms?.defaultCountry || settings.shipping?.origin?.country || "BD",
    });

    if (!phone) {
      return NextResponse.json(
        { success: false, message: "Invalid mobile number." },
        { status: 400 },
      );
    }

    const pending = await SmsOtp.findOne({
      phone,
      purpose: "login",
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!pending) {
      return NextResponse.json(
        {
          success: false,
          message: "OTP expired or not found. Request a new code.",
        },
        { status: 400 },
      );
    }

    if (pending.attempts >= SMS_OTP_MAX_ATTEMPTS) {
      pending.used = true;
      await pending.save();
      return NextResponse.json(
        {
          success: false,
          message: "Too many invalid attempts. Request a new OTP code.",
        },
        { status: 400 },
      );
    }

    const incomingHash = hashSmsOtp(parsed.data.code);
    if (!timingSafeHexEqual(pending.codeHash, incomingHash)) {
      pending.attempts += 1;
      if (pending.attempts >= SMS_OTP_MAX_ATTEMPTS) {
        pending.used = true;
      }
      await pending.save();
      return NextResponse.json(
        { success: false, message: "Invalid OTP code. Please try again." },
        { status: 400 },
      );
    }

    pending.used = true;
    await pending.save();

    const phoneCandidates = phoneLookupVariants(phone);
    let user = await User.findOne({
      phone: { $in: phoneCandidates },
    }).lean();

    if (!user) {
      if (isAdminConsoleHost(getRequestHost(request.headers))) {
        return NextResponse.json(
          {
            success: false,
            message: "Only administrators and staff can sign in here.",
          },
          { status: 403 },
        );
      }
      user = await createPhoneCustomerUser({
        name: parsed.data.name,
        phone,
      });
    }

    const reqHost = getRequestHost(request.headers);
    if (!isLoopbackHost(reqHost)) {
      const isPrivileged = isPrivilegedConsoleRole(user.role, user.roles);
      if (!isAdminConsoleHost(reqHost) && isPrivileged) {
        return NextResponse.json(
          { success: false, message: "Invalid OTP code. Please try again." },
          { status: 401 },
        );
      }
      if (isAdminConsoleHost(reqHost) && !isPrivileged) {
        return NextResponse.json(
          {
            success: false,
            message: "Only administrators and staff can sign in here.",
          },
          { status: 403 },
        );
      }
    }

    if (
      user.status === USER_ACCOUNT_STATUS.BANNED ||
      user.status === USER_ACCOUNT_STATUS.INACTIVE
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This account is currently inactive or suspended.",
        },
        { status: 403 },
      );
    }

    const ctx = await getAuthContext();
    const session = await ctx.internalAdapter.createSession(String(user._id));

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        },
      },
    });

    setAuthSessionCookie(response, request, session.token, ctx);

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to verify OTP",
      },
      { status: 500 },
    );
  }
}
