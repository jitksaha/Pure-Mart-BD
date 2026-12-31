import "server-only";

import { DEFAULT_STORE_NAME } from "@/config/branding.config";
import { appBaseUrl } from "@/lib/app-url";
import { buildShortTrackingUrl } from "@/lib/orders/short-tracking-link";
import { connectDB } from "@/lib/db";
import { Order, User, getSettings } from "@/models";
import { normalizePhoneNumber } from "@/lib/sms/phone";
import { sendSms } from "@/lib/sms/sms";
import {
  renderSmsTemplate,
  resolveSmsTemplate,
  type SmsTemplateEvent,
} from "@/lib/sms/sms-templates";

export type OrderSmsEvent = Exclude<SmsTemplateEvent, "otpLogin">;

const STATUS_TO_SMS_EVENT: Record<string, OrderSmsEvent> = {
  pending: "orderPlaced",
  processing: "orderProcessing",
  shipped: "orderShipped",
  delivered: "orderDelivered",
  cancelled: "orderCancelled",
};

export function smsEventForOrderStatus(
  status: string | undefined,
): OrderSmsEvent | null {
  if (!status) return null;
  return STATUS_TO_SMS_EVENT[status.toLowerCase()] ?? null;
}

export async function resolveOrderRecipientPhone(params: {
  order: {
    shippingAddress?: { phone?: string | null; country?: string | null } | null;
    customerId?: unknown;
  };
  defaultCountry?: string;
}): Promise<string | undefined> {
  const { order, defaultCountry } = params;
  let rawPhone = order.shippingAddress?.phone?.trim() || "";

  if (!rawPhone && order.customerId) {
    const customer = await User.findById(order.customerId)
      .select("phone")
      .lean();
    rawPhone = customer?.phone?.trim() || "";
  }

  if (!rawPhone) return undefined;

  return normalizePhoneNumber(rawPhone, {
    country: order.shippingAddress?.country,
    defaultCountry: defaultCountry || "BD",
  });
}

export async function sendOrderEventSms(params: {
  orderId: string;
  event: OrderSmsEvent;
  customBody?: string;
  overrideTo?: string;
  manual?: boolean;
}) {
  await connectDB();
  const [settings, order] = await Promise.all([
    getSettings(),
    Order.findById(params.orderId)
      .select(
        "orderNumber total status shippingAddress shipping customerId",
      )
      .lean(),
  ]);

  if (!order) {
    return { status: "failed" as const, error: "Order not found" };
  }

  if (!settings.sms?.enabled) {
    return {
      status: "failed" as const,
      error: "SMS is disabled in Settings → SMS",
    };
  }

  const template = resolveSmsTemplate(settings.sms?.templates, params.event);
  if (!params.manual && !template.enabled) {
    return { status: "skipped" as const };
  }

  const defaultCountry =
    settings.sms?.defaultCountry ||
    settings.shipping?.origin?.country ||
    "BD";

  const to = params.overrideTo
    ? normalizePhoneNumber(params.overrideTo, {
        country: order.shippingAddress?.country,
        defaultCountry,
      })
    : await resolveOrderRecipientPhone({ order, defaultCountry });

  if (!to) {
    return {
      status: "failed" as const,
      error: "No valid recipient phone number found for this order",
    };
  }

  const storeName = settings.general?.storeName?.trim() || DEFAULT_STORE_NAME;
  const customerName =
    order.shippingAddress?.fullName ||
    [order.shippingAddress?.firstName, order.shippingAddress?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    "গ্রাহক";

  const bodySource = params.customBody?.trim() || template.body;
  const renderedBody = renderSmsTemplate(bodySource, {
    storeName,
    customerName,
    orderNumber: order.orderNumber,
    total: typeof order.total === "number" ? order.total.toFixed(0) : "0",
    trackingNumber: order.shipping?.trackingNumber || "প্রক্রিয়াধীন",
    trackingLink: buildShortTrackingUrl(order.orderNumber, appBaseUrl()),
  });

  const dedupeKey = params.manual
    ? undefined
    : `order-sms:${String(order._id)}:${params.event}`;

  return sendSms({
    to,
    body: renderedBody,
    category: `order_${params.event}`,
    dedupeKey,
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    userId: order.customerId ? String(order.customerId) : undefined,
    settings,
  });
}
