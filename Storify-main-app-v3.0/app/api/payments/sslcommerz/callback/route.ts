import { NextResponse } from "next/server";
import { PAYMENT_STATUS } from "@/config/app.config";
import { defaultLocale, isValidLocale } from "@/config/i18n.config";
import { connectDB } from "@/lib/db";
import {
  validateSslCommerzTransaction,
  verifySslCommerzAmountAndStatus,
} from "@/lib/payments/sslcommerz";
import { resolveSslCommerzCredentials } from "@/lib/settings/credentials";
import { Order } from "@/models/order.model";
import { getSettings } from "@/models/settings.model";

async function extractCallbackParams(request: Request) {
  const url = new URL(request.url);
  let valId = url.searchParams.get("val_id") || "";
  let tranId = url.searchParams.get("tran_id") || "";
  let valueA = url.searchParams.get("value_a") || "";

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = new URLSearchParams(await request.text());
      valId = form.get("val_id") || valId;
      tranId = form.get("tran_id") || tranId;
      valueA = form.get("value_a") || valueA;
    } else if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      valId = String(form.get("val_id") || valId);
      tranId = String(form.get("tran_id") || tranId);
      valueA = String(form.get("value_a") || valueA);
    }
  }

  return {
    url,
    statusParam: url.searchParams.get("status") || "fail",
    orderIdParam: url.searchParams.get("orderId") || "",
    localeParam: url.searchParams.get("locale") || "",
    valId,
    tranId,
    valueA,
  };
}

async function handleCallback(request: Request) {
  await connectDB();

  const {
    url,
    statusParam,
    orderIdParam,
    localeParam,
    valId,
    tranId,
    valueA,
  } = await extractCallbackParams(request);

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;
  const targetOrderId = orderIdParam || valueA;
  const rawLocale = localeParam.replace(/^\/+/, "").toLowerCase();
  const prefix =
    isValidLocale(rawLocale) && rawLocale !== defaultLocale
      ? `/${rawLocale}`
      : "";

  const failRedirect = (reason: "cancelled" | "failed") => {
    const orderQuery = targetOrderId
      ? `&orderId=${encodeURIComponent(targetOrderId)}`
      : "";
    return NextResponse.redirect(
      `${origin}${prefix}/checkout?payment=${reason}${orderQuery}`,
      303,
    );
  };

  if (statusParam !== "success" || !valId || !targetOrderId) {
    return failRedirect(statusParam === "cancel" ? "cancelled" : "failed");
  }

  const settings = await getSettings();
  const creds = resolveSslCommerzCredentials(settings.payment?.sslcommerz);
  if (!creds.storeId || !creds.storePassword) {
    return failRedirect("failed");
  }

  const order = await Order.findById(targetOrderId);
  if (!order) {
    return failRedirect("failed");
  }

  try {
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
      return failRedirect("failed");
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

    const successParams = new URLSearchParams();
    if (order.orderNumber) {
      successParams.set("order", String(order.orderNumber));
    }
    successParams.set("orderId", String(order._id));

    return NextResponse.redirect(
      `${origin}${prefix}/checkout/success?${successParams.toString()}`,
      303,
    );
  } catch {
    return failRedirect("failed");
  }
}

export async function POST(request: Request) {
  return handleCallback(request);
}

export async function GET(request: Request) {
  return handleCallback(request);
}
