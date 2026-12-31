import { NextResponse } from "next/server";
import * as z from "zod";
import { PAYMENT_STATUS } from "@/config/app.config";
import { defaultLocale, isValidLocale } from "@/config/i18n.config";
import { connectDB } from "@/lib/db";
import { withApi } from "@/lib/api/handler";
import { ValidationError } from "@/lib/api/errors";
import { validateBody } from "@/lib/api/validate";
import { initSslCommerzSession } from "@/lib/payments/sslcommerz";
import { resolveSslCommerzCredentials } from "@/lib/settings/credentials";
import { storeCurrencyCode } from "@/lib/payments/gateway-currencies";
import { Order } from "@/models/order.model";
import { getSettings } from "@/models/settings.model";

const RetrySchema = z.object({
  orderId: z.string().min(1),
  locale: z.string().optional(),
});

export const POST = withApi(
  {
    auth: "optional",
    rateLimit: { action: "payments:sslcommerz:retry", preset: "moderate" },
  },
  async ({ request }) => {
  const { orderId, locale } = await validateBody(request, RetrySchema);
  await connectDB();

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ValidationError("Order not found");
  }
  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new ValidationError("This order has already been paid");
  }
  if (order.paymentMethod !== "sslcommerz") {
    throw new ValidationError("This order does not use SSLCommerz payment");
  }

  const settings = await getSettings();
  const sslSettings = settings.payment?.sslcommerz;
  if (!sslSettings?.enabled) {
    throw new ValidationError("SSLCommerz is currently disabled");
  }
  const creds = resolveSslCommerzCredentials(sslSettings);
  if (!creds.storeId || !creds.storePassword) {
    throw new ValidationError("SSLCommerz credentials are not configured");
  }

  const reqUrl = new URL(request.url);
  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || reqUrl.origin;
  const normalizedLocale = String(locale || "")
    .replace(/^\/+/, "")
    .toLowerCase();
  const localePrefix =
    isValidLocale(normalizedLocale) && normalizedLocale !== defaultLocale
      ? `/${normalizedLocale}`
      : "";
  const tranId = `PM-${String(order.orderNumber || order._id)}-${Date.now()}`;

  const itemNames = Array.isArray(order.items)
    ? order.items
        .map((it: { name?: string }) => it?.name)
        .filter(Boolean)
        .join(", ")
    : "";

  const addr = order.shippingAddress || {};
  const sessionInit = await initSslCommerzSession({
    storeId: creds.storeId,
    storePassword: creds.storePassword,
    mode: creds.mode,
    totalAmount: Number(order.total || 0),
    currency: storeCurrencyCode(settings) || "BDT",
    tranId,
    successUrl: `${origin}/api/payments/sslcommerz/callback?status=success&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
    failUrl: `${origin}/api/payments/sslcommerz/callback?status=fail&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
    cancelUrl: `${origin}/api/payments/sslcommerz/callback?status=cancel&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
    ipnUrl: `${origin}/api/payments/sslcommerz/ipn`,
    customerName: addr.fullName || "Pure Mart Customer",
    customerEmail: order.customerEmail || "customer@puremartbd.com",
    customerPhone: addr.phone || "01700000000",
    customerAddress: addr.street || "Dhaka",
    customerCity: addr.city || "Dhaka",
    customerPostcode: addr.postalCode || "1200",
    customerCountry: addr.country || "Bangladesh",
    productName: itemNames || `Order ${order.orderNumber}`,
    valueA: String(order._id),
  });

  await Order.updateOne({ _id: order._id }, { $set: { paymentId: tranId } });

  return NextResponse.json({
    success: true,
    data: {
      orderId: String(order._id),
      sessionkey: sessionInit.sessionkey,
      url: sessionInit.checkoutUrl,
      channels: Array.isArray(sessionInit.desc) ? sessionInit.desc : [],
    },
  });
});
