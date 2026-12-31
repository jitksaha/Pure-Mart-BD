import { Types } from "mongoose";
import * as z from "zod";
import { connectDB } from "@/lib/db";
import { Order, SmsDelivery, getSettings } from "@/models";
import { withApi } from "@/lib/api/handler";
import { validateBody } from "@/lib/api/validate";
import { notFoundResponse, successResponse } from "@/lib/api/response";
import { ValidationError } from "@/lib/api/errors";
import { retrySmsDelivery, isSmsDeliveryConfigured } from "@/lib/sms/sms";
import {
  resolveOrderRecipientPhone,
  sendOrderEventSms,
} from "@/lib/sms/order-sms";
import {
  SMS_TEMPLATE_EVENTS,
  resolveSmsCharLimit,
  resolveSmsTemplate,
} from "@/lib/sms/sms-templates";

const OrderSmsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send"),
    event: z
      .enum([
        "orderPlaced",
        "orderProcessing",
        "orderShipped",
        "orderDelivered",
        "orderCancelled",
      ])
      .default("orderPlaced"),
    body: z.string().max(1600).optional(),
    to: z.string().max(40).optional(),
  }),
  z.object({
    action: z.literal("retry"),
    deliveryId: z.string().min(1),
  }),
]);

export const GET = withApi<{ id: string }>(
  { auth: "admin" },
  async ({ params }) => {
    const { id } = params;
    if (!Types.ObjectId.isValid(id)) {
      return notFoundResponse("Order");
    }

    await connectDB();
    const [order, settings] = await Promise.all([
      Order.findById(id)
        .select("orderNumber total status shippingAddress shipping customerId")
        .lean(),
      getSettings(),
    ]);

    if (!order) {
      return notFoundResponse("Order");
    }

    const defaultCountry =
      settings.sms?.defaultCountry ||
      settings.shipping?.origin?.country ||
      "BD";
    const phone = await resolveOrderRecipientPhone({ order, defaultCountry });

    const historyQuery = phone
      ? { $or: [{ orderId: order._id }, { to: phone }] }
      : { orderId: order._id };

    const history = await SmsDelivery.find(historyQuery)
      .sort({ createdAt: -1 })
      .limit(25)
      .select(
        "to body category status provider providerMessageId lastError createdAt sentAt orderNumber",
      )
      .lean();

    const templates = Object.fromEntries(
      SMS_TEMPLATE_EVENTS.filter((ev) => ev !== "otpLogin").map((ev) => [
        ev,
        resolveSmsTemplate(settings.sms?.templates, ev),
      ]),
    );

    return successResponse({
      orderNumber: order.orderNumber,
      phone: phone || order.shippingAddress?.phone || "",
      smsEnabled: Boolean(settings.sms?.enabled),
      smsConfigured: isSmsDeliveryConfigured(settings),
      allowLongSms: Boolean(settings.sms?.allowLongSms),
      charLimit: resolveSmsCharLimit(settings.sms?.allowLongSms),
      templates,
      history,
    });
  },
);

export const POST = withApi<{ id: string }>(
  {
    auth: "admin",
    demo: "block-mutations",
    rateLimit: { action: "admin:orders:sms", preset: "moderate" },
  },
  async ({ request, params }) => {
    const { id } = params;
    if (!Types.ObjectId.isValid(id)) {
      return notFoundResponse("Order");
    }

    const body = await validateBody(request, OrderSmsActionSchema);

    if (body.action === "retry") {
      if (!Types.ObjectId.isValid(body.deliveryId)) {
        throw new ValidationError("Invalid SMS delivery ID");
      }
      const result = await retrySmsDelivery(body.deliveryId);
      if (result.status === "failed") {
        throw new ValidationError(result.error || "SMS retry failed");
      }
      return successResponse(result, "SMS resent successfully");
    }

    const result = await sendOrderEventSms({
      orderId: id,
      event: body.event,
      customBody: body.body,
      overrideTo: body.to,
      manual: true,
    });

    if (result.status === "failed") {
      throw new ValidationError(result.error || "Failed to send SMS");
    }

    return successResponse(result, "SMS sent successfully");
  },
);
