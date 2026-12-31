import { Types } from "mongoose";
import * as z from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { withApi } from "@/lib/api/handler";
import { validateBody } from "@/lib/api/validate";
import { notFoundResponse, successResponse } from "@/lib/api/response";
import { TEAM_USER_ROLES } from "@/lib/access/staff-role";
import { isVendorOwnedStaff } from "@/lib/access/staff-ownership";
import { createAuditContext } from "@/lib/audit";
import {
  cancelStaffEmailChange,
  confirmStaffEmailChange,
  initiateStaffEmailChange,
} from "@/lib/access/staff-email-change";

const EmailChangePayloadSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("initiate"),
    newEmail: z.string().min(3).max(254),
    currentPassword: z.string().max(200).optional(),
  }),
  z.object({
    action: z.literal("confirm"),
    verificationCode: z.string().min(4).max(20),
  }),
  z.object({
    action: z.literal("cancel"),
  }),
]);

export const POST = withApi<{ id: string }>(
  {
    auth: "admin",
    rateLimit: { action: "admin:staff:change-email", preset: "moderate" },
  },
  async ({ request, params, session }) => {
    const { id } = params;
    if (!Types.ObjectId.isValid(id)) {
      return notFoundResponse("Team member");
    }

    await connectDB();

    const user = await User.findOne({
      _id: id,
      role: { $in: TEAM_USER_ROLES },
    })
      .select("_id")
      .lean();

    if (!user || (await isVendorOwnedStaff(id))) {
      return notFoundResponse("Team member");
    }

    const body = await validateBody(request, EmailChangePayloadSchema);

    if (body.action === "initiate") {
      const result = await initiateStaffEmailChange({
        targetUserId: id,
        actorUserId: session.user.id,
        newEmail: body.newEmail,
        currentPassword: body.currentPassword,
        signedInAt: session.session?.createdAt,
      });
      return successResponse(result);
    }

    if (body.action === "confirm") {
      const result = await confirmStaffEmailChange({
        targetUserId: id,
        actorUserId: session.user.id,
        currentSessionId: session.session?.id,
        verificationCode: body.verificationCode,
        auditContext: createAuditContext(request, session),
      });
      return successResponse(result);
    }

    await cancelStaffEmailChange(id);
    return successResponse({ cancelled: true });
  },
);
