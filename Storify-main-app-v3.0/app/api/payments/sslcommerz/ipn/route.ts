import { NextResponse } from "next/server";
import { PAYMENT_STATUS } from "@/config/app.config";
import { connectDB } from "@/lib/db";
import {
  validateSslCommerzTransaction,
  verifySslCommerzAmountAndStatus,
} from "@/lib/payments/sslcommerz";
import { resolveSslCommerzCredentials } from "@/lib/settings/credentials";
import { Order } from "@/models/order.model";
import { getSettings } from "@/models/settings.model";

/**
 * SSLCommerz Server-to-Server IPN (Instant Payment Notification) handler.
 */
export async function POST(request: Request) {
  try {
    await connectDB();

    const contentType = request.headers.get("content-type") || "";
    let valId = "";
    let tranId = "";
    let valueA = "";
    let ipnStatus = "";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = new URLSearchParams(await request.text());
      valId = form.get("val_id") || "";
      tranId = form.get("tran_id") || "";
      valueA = form.get("value_a") || "";
      ipnStatus = form.get("status") || "";
    } else if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      valId = String(form.get("val_id") || "");
      tranId = String(form.get("tran_id") || "");
      valueA = String(form.get("value_a") || "");
      ipnStatus = String(form.get("status") || "");
    }

    if (!valId || (ipnStatus !== "VALID" && ipnStatus !== "VALIDATED")) {
      return NextResponse.json({ received: true, verified: false });
    }

    const settings = await getSettings();
    const creds = resolveSslCommerzCredentials(settings.payment?.sslcommerz);
    if (!creds.storeId || !creds.storePassword) {
      return NextResponse.json(
        { received: false, message: "SSLCommerz not configured" },
        { status: 400 },
      );
    }

    const orderQuery = valueA
      ? { _id: valueA }
      : tranId
        ? { paymentId: tranId }
        : null;
    if (!orderQuery) {
      return NextResponse.json({ received: true, verified: false });
    }

    const order = await Order.findOne(orderQuery);
    if (!order) {
      return NextResponse.json({ received: true, verified: false });
    }

    const verified = await validateSslCommerzTransaction({
      storeId: creds.storeId,
      storePassword: creds.storePassword,
      mode: creds.mode,
      valId,
    });

    const expectedTranId =
      order.paymentStatus !== PAYMENT_STATUS.PAID && order.paymentId
        ? String(order.paymentId)
        : tranId;
    const ok = verifySslCommerzAmountAndStatus({
      verified,
      expectedAmount: Number(order.total || 0),
      tranId: expectedTranId,
    });
    if (!ok) {
      return NextResponse.json({ received: true, verified: false });
    }

    if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
      await Order.updateOne(
        { _id: order._id },
        {
          $set: {
            paymentStatus: PAYMENT_STATUS.PAID,
            paymentId: verified.val_id || valId,
            paidAt: new Date(),
          },
        },
      );
    }

    return NextResponse.json({ received: true, verified: true });
  } catch (err) {
    return NextResponse.json(
      {
        received: false,
        message: err instanceof Error ? err.message : "IPN error",
      },
      { status: 500 },
    );
  }
}
