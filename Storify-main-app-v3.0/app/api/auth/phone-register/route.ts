import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import { connectDB } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/auth";
import { upsertCredentialPassword } from "@/lib/auth/auth-credentials";
import {
  createPhoneCustomerUser,
  phoneLookupVariants,
  setAuthSessionCookie,
} from "@/lib/auth/phone-auth";
import { normalizePhoneNumber } from "@/lib/sms/phone";
import { User, getSettings } from "@/models";

const PhoneRegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().min(6, "Enter a valid mobile number").max(30),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = PhoneRegisterSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ||
            "Please enter a valid name, mobile number, and password.",
        },
        { status: 400 },
      );
    }

    const conn = await connectDB();
    const db = conn.connection.db;
    if (!db) {
      throw new Error("Database connection is not ready");
    }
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

    const existing = await User.findOne({
      phone: { $in: phoneLookupVariants(phone) },
    }).lean();

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "An account with this mobile number already exists. Please sign in.",
        },
        { status: 409 },
      );
    }

    const user = await createPhoneCustomerUser({
      name: parsed.data.name,
      phone,
    });

    await upsertCredentialPassword(db, user._id, parsed.data.password);

    const ctx = await getAuthContext();
    const session = await ctx.internalAdapter.createSession(String(user._id));

    const response = NextResponse.json(
      {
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
      },
      { status: 201 },
    );

    setAuthSessionCookie(response, request, session.token, ctx);
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to register account",
      },
      { status: 500 },
    );
  }
}
