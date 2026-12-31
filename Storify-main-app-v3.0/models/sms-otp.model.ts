import crypto from "crypto";
import mongoose, { Schema, type Document, type Model } from "mongoose";

export const SMS_OTP_TTL_MS = 5 * 60 * 1000;
export const SMS_OTP_MAX_ATTEMPTS = 5;

export interface ISmsOtp extends Document {
  phone: string;
  codeHash: string;
  purpose: "login" | "verify";
  expiresAt: Date;
  attempts: number;
  used: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SmsOtpSchema = new Schema<ISmsOtp>(
  {
    phone: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ["login", "verify"],
      default: "login",
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + SMS_OTP_TTL_MS),
    },
    attempts: {
      type: Number,
      default: 0,
    },
    used: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

SmsOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });
SmsOtpSchema.index({ phone: 1, purpose: 1, used: 1, expiresAt: 1 });

export function hashSmsOtp(code: string): string {
  return crypto.createHash("sha256").update(code.trim()).digest("hex");
}

export const SmsOtp = ((mongoose.models.SmsOtp as Model<ISmsOtp> | undefined) ??
  mongoose.model<ISmsOtp>("SmsOtp", SmsOtpSchema)) as Model<ISmsOtp>;
