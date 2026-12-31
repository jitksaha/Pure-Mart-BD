import { NextRequest } from "next/server";
import { Types } from "mongoose";
import * as z from "zod";
import { StaffProfile } from "@/models";
import { VENDOR_PERMISSIONS } from "@/config/permissions.config";
import { requireVendorStaffPermission } from "@/lib/access/vendor-staff-guard";
import { VENDOR_OWNED_STAFF_FILTER } from "@/lib/access/staff-ownership";
import { handleApiError } from "@/lib/api/errors";
import { validateBody } from "@/lib/api/validate";
import { notFoundResponse, successResponse } from "@/lib/api/response";
import { createAuditContext } from "@/lib/audit";
import { getDemoModeMutationResponse } from "@/lib/demo-mode";
import {
  cancelStaffEmailChange,
  confirmStaffEmailChange,
  initiateStaffEmailChange,
} from "@/lib/access/staff-email-change";

interface RouteParams {
  params: Promise<{ id: string }>;
}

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

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const demoBlocked = getDemoModeMutationResponse();
    if (demoBlocked) return demoBlocked;

    const { session, vendor } = await requireVendorStaffPermission(
      request,
      [
        VENDOR_PERMISSIONS.MANAGE_STAFF,
        VENDOR_PERMISSIONS.MANAGE_STORE_SETTINGS,
      ],
      "vendor:staff:change-email",
      "moderate",
    );

    const { id } = await params;
    if (!Types.ObjectId.isValid(id)) {
      return notFoundResponse("Staff member");
    }

    const profile = await StaffProfile.findOne({
      userId: id,
      vendorIds: vendor._id,
      ...VENDOR_OWNED_STAFF_FILTER,
    })
      .select("_id")
      .lean();

    if (!profile) {
      return notFoundResponse("Staff member");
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
        auditContext: {
          ...createAuditContext(request, session),
          vendorId: String(vendor._id),
        },
      });
      return successResponse(result);
    }

    await cancelStaffEmailChange(id);
    return successResponse({ cancelled: true });
  } catch (error) {
    return handleApiError(error);
  }
}
