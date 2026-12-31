import crypto from "crypto";
import mongoose, { Schema, type Document, type Model, Types } from "mongoose";

export const EMAIL_CHANGE_TTL_MS = 15 * 60 * 1000;
export const EMAIL_CHANGE_MAX_ATTEMPTS = 5;

export interface IEmailChangeRequest extends Document {
  targetUserId: Types.ObjectId;
  requestedByUserId: Types.ObjectId;
  currentEmail: string;
  newEmail: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  used: boolean;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EmailChangeRequestSchema = new Schema<IEmailChangeRequest>(
  {
    targetUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    requestedByUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    currentEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    newEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + EMAIL_CHANGE_TTL_MS),
    },
    attempts: {
      type: Number,
      default: 0,
    },
    used: {
      type: Boolean,
      default: false,
    },
    verifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

EmailChangeRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });
EmailChangeRequestSchema.index({ targetUserId: 1, used: 1, expiresAt: 1 });

export function hashEmailChangeCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim()).digest("hex");
}

export const EmailChangeRequest = ((mongoose.models
  .EmailChangeRequest as Model<IEmailChangeRequest> | undefined) ??
  mongoose.model<IEmailChangeRequest>(
    "EmailChangeRequest",
    EmailChangeRequestSchema,
  )) as Model<IEmailChangeRequest>;
