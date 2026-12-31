import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Shipment } from "@/models/shipment.model";
import { getSettings } from "@/models/settings.model";
import { resolveSteadfastCredentials } from "@/lib/settings/credentials";
import {
  acquireWebhookLease,
  completeWebhookLease,
  failWebhookLease,
} from "@/lib/payments/webhook-event-lease";
import { carrierAdapter } from "@/lib/shipping/carriers/registry";
import { enqueueShipmentJob } from "@/lib/shipping/carriers/shipment-worker";
import { carrierWebhookTokenMatches } from "@/lib/shipping/carriers/webhook-secret";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  await connectDB();
  const settings = await getSettings();
  const { webhookToken } = resolveSteadfastCredentials(
    settings.shipping?.carriers?.steadfast,
  );

  if (webhookToken) {
    const authHeader = request.headers.get("authorization") || "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const presented =
      bearer || request.headers.get("x-api-key") || request.headers.get("x-steadfast-token");
    if (!carrierWebhookTokenMatches(presented, webhookToken)) {
      return NextResponse.json({ received: false }, { status: 401 });
    }
  }

  const rawBody = await request.text();
  const envelope = carrierAdapter("steadfast").parseWebhook({
    rawBody,
    headers: request.headers,
    url: new URL(request.url),
  });
  if (!envelope) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const acquired = await acquireWebhookLease({
    provider: "steadfast",
    eventId: envelope.eventId,
    type: envelope.type,
    objectId: envelope.objectId ?? null,
  });
  if (!acquired) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    const shipment = await Shipment.findOne({
      provider: "steadfast",
      $or: [
        ...(envelope.trackingNumber
          ? [{ trackingNumber: envelope.trackingNumber }]
          : []),
        ...(envelope.transactionId
          ? [{ providerTransactionId: envelope.transactionId }]
          : []),
      ],
    })
      .select("_id orderId subOrderId vendorId")
      .lean();

    if (!shipment) {
      await completeWebhookLease("steadfast", envelope.eventId);
      return NextResponse.json({ received: true, unmatched: true });
    }

    await enqueueShipmentJob({
      orderId: shipment.orderId,
      subOrderId: shipment.subOrderId,
      vendorId: shipment.vendorId,
      shipmentId: shipment._id,
      kind: "sync_tracking",
      provider: "steadfast",
    });

    await completeWebhookLease("steadfast", envelope.eventId);
    return NextResponse.json({ received: true });
  } catch (err) {
    await failWebhookLease("steadfast", envelope.eventId, err);
    return NextResponse.json({ received: false }, { status: 500 });
  }
}
