import { NextResponse } from "next/server";
import * as z from "zod";
import { PAYMENT_STATUS } from "@/config/app.config";
import { withApi } from "@/lib/api/handler";
import { initSslCommerzSession } from "@/lib/payments/sslcommerz";
import { storeCurrencyCode } from "@/lib/payments/gateway-currencies";
import { resolveSslCommerzCredentials } from "@/lib/settings/credentials";
import { Order } from "@/models/order.model";
import { getSettings } from "@/models/settings.model";

const InitSchema = z.object({
  orderId: z.string().min(1),
  locale: z.string().min(2).max(10).optional(),
});

export const POST = withApi(
  {
    auth: "optional",
    rateLimit: { action: "payments:sslcommerz:init", preset: "moderate" },
  },
  async ({ request }) => {
    const body = InitSchema.parse(await request.json());
    const settings = await getSettings();

    if (!settings.payment?.sslcommerz?.enabled) {
      return NextResponse.json(
        { success: false, message: "SSLCommerz is not enabled" },
        { status: 400 },
      );
    }

    const creds = resolveSslCommerzCredentials(settings.payment.sslcommerz);
    if (!creds.storeId || !creds.storePassword) {
      return NextResponse.json(
        { success: false, message: "SSLCommerz credentials are not configured" },
        { status: 400 },
      );
    }

    const order = await Order.findById(body.orderId);
    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found" },
        { status: 404 },
      );
    }

    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      return NextResponse.json(
        { success: false, message: "Order is already paid" },
        { status: 400 },
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      request.headers.get("origin") ||
      new URL(request.url).origin;
    const localePrefix = body.locale ? `/${body.locale}` : "";
    const tranId = `PM-${String(order.orderNumber || order._id)}-${Date.now()}`;
    const currency = order.currency || storeCurrencyCode(settings) || "BDT";

    const itemNames = Array.isArray(order.items)
      ? order.items
          .map((it: { name?: string }) => it?.name)
          .filter(Boolean)
          .join(", ")
      : "";

    const shipping = (order.shippingAddress || {}) as {
      firstName?: string;
      lastName?: string;
      phone?: string;
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };

    const customerName =
      [shipping.firstName, shipping.lastName].filter(Boolean).join(" ").trim() ||
      "Pure Mart Customer";

    const session = await initSslCommerzSession({
      storeId: creds.storeId,
      storePassword: creds.storePassword,
      mode: creds.mode,
      totalAmount: Number(order.total || 0),
      currency,
      tranId,
      successUrl: `${origin}/api/payments/sslcommerz/callback?status=success&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
      failUrl: `${origin}/api/payments/sslcommerz/callback?status=fail&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
      cancelUrl: `${origin}/api/payments/sslcommerz/callback?status=cancel&orderId=${encodeURIComponent(String(order._id))}&locale=${encodeURIComponent(localePrefix)}`,
      ipnUrl: `${origin}/api/payments/sslcommerz/ipn`,
      customerName,
      customerEmail: order.guestEmail || "customer@puremartbd.com",
      customerPhone: shipping.phone || "01700000000",
      customerAddress: shipping.street || "Dhaka",
      customerCity: shipping.city || shipping.state || "Dhaka",
      customerPostcode: shipping.postalCode || "1200",
      customerCountry: shipping.country || "Bangladesh",
      productName: itemNames || `Order ${order.orderNumber}`,
      valueA: String(order._id),
    });

    await Order.updateOne(
      { _id: order._id },
      { $set: { paymentId: tranId } },
    );

    return NextResponse.json({
      success: true,
      data: {
        redirectUrl: session.checkoutUrl,
        tranId,
        sessionKey: session.sessionkey,
      },
    });
  },
);
