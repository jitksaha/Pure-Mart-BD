import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import { DEFAULT_STORE_NAME } from "@/config/branding.config";
import { connectDB } from "@/lib/db";
import { phoneLookupVariants } from "@/lib/auth/phone-auth";
import { SmsOtp, User, getSettings } from "@/models";
import { SMS_OTP_TTL_MS, hashSmsOtp } from "@/models/sms-otp.model";
import { normalizePhoneNumber } from "@/lib/sms/phone";
import { isSmsDeliveryConfigured, sendSms } from "@/lib/sms/sms";
import { renderSmsTemplate, resolveSmsTemplate } from "@/lib/sms/sms-templates";

const SendOtpSchema = z.object({
  phone: z.string().trim().min(6).max(30),
  purpose: z.enum(["login", "register"]).optional().default("login"),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = SendOtpSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid mobile number." },
        { status: 400 },
      );
    }

    await connectDB();
    const settings = await getSettings();

    if (
      !settings.sms?.enabled ||
      settings.sms.otpEnabled === false ||
      !isSmsDeliveryConfigured(settings)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "SMS OTP login is currently unavailable.",
        },
        { status: 400 },
      );
    }

    const otpTemplate = resolveSmsTemplate(settings.sms?.templates, "otpLogin");
    if (!otpTemplate.enabled) {
      return NextResponse.json(
        {
          success: false,
          message: "SMS OTP login is disabled by the store administrator.",
        },
        { status: 400 },
      );
    }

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

    if (parsed.data.purpose === "register") {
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
    }

    // Invalidate previous active OTPs for this phone.
    await SmsOtp.updateMany(
      { phone, purpose: "login", used: false },
      { $set: { used: true } },
    );

    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + SMS_OTP_TTL_MS);

    await SmsOtp.create({
      phone,
      codeHash: hashSmsOtp(code),
      purpose: "login",
      expiresAt,
      attempts: 0,
      used: false,
    });

    const storeName = settings.general?.storeName?.trim() || DEFAULT_STORE_NAME;
    const body = renderSmsTemplate(otpTemplate.body, {
      storeName,
      otp: code,
      expiresMinutes: 5,
    });

    const result = await sendSms({
      to: phone,
      body,
      category: "otp_login",
      settings,
    });

    if (result.status === "failed") {
      return NextResponse.json(
        {
          success: false,
          message: result.error || "Failed to send OTP SMS. Please try again.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `OTP sent to ${phone}`,
      data: { phone, expiresAt: expiresAt.toISOString() },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to send OTP SMS",
      },
      { status: 500 },
    );
  }
}
