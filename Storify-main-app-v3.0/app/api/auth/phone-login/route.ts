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
import { verifyOwnPassword } from "@/lib/auth/own-password";
import {
  phoneLookupVariants,
  setAuthSessionCookie,
} from "@/lib/auth/phone-auth";
import { normalizePhoneNumber } from "@/lib/sms/phone";
import { User, getSettings } from "@/models";

const PhoneLoginSchema = z.object({
  phone: z.string().trim().min(6, "Enter a valid mobile number").max(30),
  password: z.string().min(1, "Password is required").max(128),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = PhoneLoginSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ||
            "Please enter your mobile number and password.",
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
        {
          success: false,
          message: "Enter a valid mobile number (e.g. 017XXXXXXXX).",
        },
        { status: 400 },
      );
    }

    const user = await User.findOne({
      phone: { $in: phoneLookupVariants(phone) },
    }).lean();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid mobile number or password." },
        { status: 401 },
      );
    }

    const reqHost = getRequestHost(request.headers);
    if (!isLoopbackHost(reqHost)) {
      const isPrivileged = isPrivilegedConsoleRole(user.role, user.roles);
      if (!isAdminConsoleHost(reqHost) && isPrivileged) {
        return NextResponse.json(
          { success: false, message: "Invalid mobile number or password." },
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

    const passwordCheck = await verifyOwnPassword(
      String(user._id),
      parsed.data.password,
    );
    if (passwordCheck === "not_set") {
      return NextResponse.json(
        {
          success: false,
          message:
            "This account does not have a password yet. Please sign in with SMS OTP.",
        },
        { status: 401 },
      );
    }
    if (passwordCheck === "incorrect") {
      return NextResponse.json(
        { success: false, message: "Invalid mobile number or password." },
        { status: 401 },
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
        message: error instanceof Error ? error.message : "Failed to sign in",
      },
      { status: 500 },
    );
  }
}
