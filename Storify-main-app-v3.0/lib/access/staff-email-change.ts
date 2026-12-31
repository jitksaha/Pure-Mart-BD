import crypto from "crypto";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import {
  EmailChangeRequest,
  Notification,
  User,
} from "@/models";
import {
  EMAIL_CHANGE_MAX_ATTEMPTS,
  EMAIL_CHANGE_TTL_MS,
  hashEmailChangeCode,
} from "@/models/email-change-request.model";
import { NotificationType } from "@/models/notification.model";
import { ValidationError, NotFoundError } from "@/lib/api/errors";
import { verifyOwnPassword } from "@/lib/auth/own-password";
import {
  revokeAllSessions,
  revokeOtherSessions,
} from "@/lib/auth/session-revocation";
import { audit, type AuditContext } from "@/lib/audit";
import { isOwnerAdmin } from "@/lib/access/team-roles";
import { isRecentSignIn, RECENT_SIGN_IN_MESSAGE } from "@/lib/auth/recent-sign-in";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function ensureActorAuthorizedForTarget(params: {
  actorUserId: string;
  targetUserId: string;
}) {
  if (params.actorUserId === params.targetUserId) return;
  const targetIsOwner = await isOwnerAdmin(params.targetUserId);
  if (targetIsOwner) {
    throw new ValidationError(
      "Only the store owner can change the owner account email.",
    );
  }
}

async function verifyActorReauthentication(params: {
  actorUserId: string;
  currentPassword?: string;
  signedInAt?: Date | string;
}) {
  const passwordCheck = params.currentPassword?.trim()
    ? await verifyOwnPassword(params.actorUserId, params.currentPassword)
    : await verifyOwnPassword(params.actorUserId, "");

  if (passwordCheck === "not_set") {
    if (!isRecentSignIn(params.signedInAt)) {
      throw new ValidationError(RECENT_SIGN_IN_MESSAGE);
    }
    return;
  }

  if (!params.currentPassword?.trim()) {
    throw new ValidationError(
      "Enter your authorized password to authorize an email change.",
    );
  }

  if (passwordCheck === "incorrect") {
    throw new ValidationError("Your authorized password is incorrect.");
  }
}

export interface InitiateEmailChangeInput {
  targetUserId: string;
  actorUserId: string;
  newEmail: string;
  currentPassword?: string;
  signedInAt?: Date | string;
}

export interface InitiateEmailChangeResult {
  requestId: string;
  currentEmail: string;
  newEmail: string;
  verificationCode: string;
  expiresAt: string;
  smtpRequired: false;
}

/**
 * Initiates a verified email change without requiring an SMTP service.
 * Generates a cryptographically random 6-digit verification code (stored hashed
 * with a 15-minute expiry) and returns it directly to the authorized operator
 * and target user's in-app notifications.
 */
export async function initiateStaffEmailChange(
  input: InitiateEmailChangeInput,
): Promise<InitiateEmailChangeResult> {
  await connectDB();

  if (!Types.ObjectId.isValid(input.targetUserId)) {
    throw new NotFoundError("Team member");
  }

  const normalizedNewEmail = normalizeEmail(input.newEmail);
  if (!EMAIL_REGEX.test(normalizedNewEmail) || normalizedNewEmail.length > 254) {
    throw new ValidationError("Please enter a valid email address.");
  }

  const targetUser = await User.findById(input.targetUserId)
    .select("_id name email role")
    .lean();
  if (!targetUser) {
    throw new NotFoundError("Team member");
  }

  await ensureActorAuthorizedForTarget({
    actorUserId: input.actorUserId,
    targetUserId: input.targetUserId,
  });

  if (normalizeEmail(targetUser.email) === normalizedNewEmail) {
    throw new ValidationError(
      "The new email address must be different from the current email.",
    );
  }

  await verifyActorReauthentication({
    actorUserId: input.actorUserId,
    currentPassword: input.currentPassword,
    signedInAt: input.signedInAt,
  });

  const duplicate = await User.exists({
    email: normalizedNewEmail,
    _id: { $ne: targetUser._id },
  });
  if (duplicate) {
    throw new ValidationError(
      "This email address is already in use by another account.",
    );
  }

  // Invalidate any previous pending requests for this user.
  await EmailChangeRequest.updateMany(
    { targetUserId: targetUser._id, used: false },
    { $set: { used: true } },
  );

  const verificationCode = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + EMAIL_CHANGE_TTL_MS);

  const doc = await EmailChangeRequest.create({
    targetUserId: targetUser._id,
    requestedByUserId: new Types.ObjectId(input.actorUserId),
    currentEmail: normalizeEmail(targetUser.email),
    newEmail: normalizedNewEmail,
    codeHash: hashEmailChangeCode(verificationCode),
    expiresAt,
    attempts: 0,
    used: false,
  });

  // Also notify the target user in-app so verification works without SMTP.
  await Notification.create({
    userId: String(targetUser._id),
    type: NotificationType.SYSTEM,
    title: "Email change verification code",
    message: `Use verification code ${verificationCode} to confirm changing your email to ${normalizedNewEmail}. Expires in 15 minutes.`,
    data: {
      kind: "email_change_verification",
      newEmail: normalizedNewEmail,
      expiresAt: expiresAt.toISOString(),
    },
    isRead: false,
    isArchived: false,
  }).catch(() => {});

  return {
    requestId: String(doc._id),
    currentEmail: normalizeEmail(targetUser.email),
    newEmail: normalizedNewEmail,
    verificationCode,
    expiresAt: expiresAt.toISOString(),
    smtpRequired: false,
  };
}

export interface ConfirmEmailChangeInput {
  targetUserId: string;
  actorUserId: string;
  currentSessionId?: string;
  verificationCode: string;
  auditContext: AuditContext;
}

export interface ConfirmEmailChangeResult {
  email: string;
  emailVerified: true;
  emailVerifiedAt: string;
}

/**
 * Verifies the 6-digit confirmation code and updates the user's email
 * atomically, revoking stale sessions and writing an audit log entry.
 */
export async function confirmStaffEmailChange(
  input: ConfirmEmailChangeInput,
): Promise<ConfirmEmailChangeResult> {
  await connectDB();

  if (!Types.ObjectId.isValid(input.targetUserId)) {
    throw new NotFoundError("Team member");
  }

  const sanitizedCode = input.verificationCode.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(sanitizedCode)) {
    throw new ValidationError("Enter the 6-digit verification code.");
  }

  await ensureActorAuthorizedForTarget({
    actorUserId: input.actorUserId,
    targetUserId: input.targetUserId,
  });

  const pending = await EmailChangeRequest.findOne({
    targetUserId: new Types.ObjectId(input.targetUserId),
    used: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!pending) {
    throw new ValidationError(
      "No active email verification request found. Generate a new code and try again.",
    );
  }

  if (pending.attempts >= EMAIL_CHANGE_MAX_ATTEMPTS) {
    pending.used = true;
    await pending.save();
    throw new ValidationError(
      "Too many invalid verification attempts. Please generate a new code.",
    );
  }

  const incomingHash = hashEmailChangeCode(sanitizedCode);
  if (!timingSafeHexEqual(pending.codeHash, incomingHash)) {
    pending.attempts += 1;
    if (pending.attempts >= EMAIL_CHANGE_MAX_ATTEMPTS) {
      pending.used = true;
    }
    await pending.save();
    const remaining = Math.max(0, EMAIL_CHANGE_MAX_ATTEMPTS - pending.attempts);
    throw new ValidationError(
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Too many invalid verification attempts. Please generate a new code.",
    );
  }

  const duplicate = await User.exists({
    email: pending.newEmail,
    _id: { $ne: pending.targetUserId },
  });
  if (duplicate) {
    pending.used = true;
    await pending.save();
    throw new ValidationError(
      "This email address was claimed by another account. Please choose a different email.",
    );
  }

  const targetUser = await User.findById(pending.targetUserId)
    .select("_id name email")
    .lean();
  if (!targetUser) {
    throw new NotFoundError("Team member");
  }

  const verifiedAt = new Date();
  pending.used = true;
  pending.verifiedAt = verifiedAt;
  await pending.save();

  await User.updateOne(
    { _id: pending.targetUserId },
    {
      $set: {
        email: pending.newEmail,
        emailVerified: true,
        emailVerifiedAt: verifiedAt,
      },
      $unset: { emailVerificationRequiredAt: 1 },
    },
  );

  // Invalidate old sessions so auth state reflects the new verified email.
  if (
    input.actorUserId === input.targetUserId &&
    input.currentSessionId
  ) {
    await revokeOtherSessions(input.targetUserId, input.currentSessionId).catch(
      () => {},
    );
  } else {
    await revokeAllSessions(input.targetUserId).catch(() => {});
  }

  await audit(input.auditContext, {
    action: "UPDATE",
    resource: "user",
    resourceId: input.targetUserId,
    resourceName: `${targetUser.name || "Team member"} (${pending.newEmail})`,
    changes: {
      before: { email: pending.currentEmail },
      after: { email: pending.newEmail, emailVerified: true },
      fields: ["email", "emailVerified"],
      summary: `Changed verified email from ${pending.currentEmail} to ${pending.newEmail} (in-app verification)`,
    },
  });

  await Notification.create({
    userId: String(pending.targetUserId),
    type: NotificationType.SYSTEM,
    title: "Email address updated",
    message: `Your account email has been verified and updated to ${pending.newEmail}.`,
    data: {
      kind: "email_changed",
      email: pending.newEmail,
      verifiedAt: verifiedAt.toISOString(),
    },
    isRead: false,
    isArchived: false,
  }).catch(() => {});

  return {
    email: pending.newEmail,
    emailVerified: true,
    emailVerifiedAt: verifiedAt.toISOString(),
  };
}

export async function cancelStaffEmailChange(targetUserId: string): Promise<void> {
  await connectDB();
  if (!Types.ObjectId.isValid(targetUserId)) return;
  await EmailChangeRequest.updateMany(
    { targetUserId: new Types.ObjectId(targetUserId), used: false },
    { $set: { used: true } },
  );
}
