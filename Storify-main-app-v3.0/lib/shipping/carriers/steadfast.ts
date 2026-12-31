import { carrierSupportsOrigin } from "@/lib/shipping/carrier-config";
import { roundMoney } from "@/lib/intl/money";
import {
  CARRIER_ERROR_CODES,
  CarrierError,
  type CarrierFailure,
} from "./errors";
import { normalizeSteadfastStatus } from "./status-map";
import type {
  CarrierAdapter,
  CarrierContext,
  CarrierLabel,
  CarrierRateQuote,
  CarrierShipmentRequest,
  CarrierTracking,
  CarrierWebhookEnvelope,
} from "./types";
import {
  steadfastCreateOrder,
  steadfastGetBalance,
  steadfastStatusByCid,
  steadfastStatusByTrackingCode,
  type SteadfastAuth,
} from "./steadfast-client";

function requireAuth(ctx: CarrierContext): SteadfastAuth {
  const apiKey = ctx.steadfast?.apiKey?.trim();
  const secretKey = ctx.steadfast?.secretKey?.trim();
  if (!apiKey || !secretKey) {
    throw new CarrierError({
      provider: "steadfast",
      code: CARRIER_ERROR_CODES.NOT_CONFIGURED,
      message:
        "Steadfast Api-Key and Secret-Key are not configured in Settings → Shipping",
      permanent: true,
    });
  }
  return { apiKey, secretKey };
}

/**
 * Normalizes Bangladesh phone numbers into Steadfast's required 11-digit
 * `01XXXXXXXXX` format (stripping `+88`, `88`, spaces, and dashes).
 */
function normalizeBdPhone(raw: string | undefined): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  if (digits.startsWith("1") && digits.length === 10) {
    return `0${digits}`;
  }
  return digits;
}

function sanitizeInvoice(reference: string, orderNumber: string): string {
  const base = (reference || orderNumber || `ORD-${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 50);
  return base || `ORD-${Date.now()}`;
}

function buildRecipientAddress(req: CarrierShipmentRequest): string {
  const parts = [
    req.shipTo.street1,
    req.shipTo.street2,
    req.shipTo.city,
    req.shipTo.state,
    req.shipTo.postalCode,
  ]
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  return parts.join(", ").slice(0, 250);
}

function buildOrderNote(req: CarrierShipmentRequest): string | undefined {
  if (!req.items?.length) return undefined;
  return req.items
    .map((item) => `${item.name} x${item.quantity}`)
    .join(", ")
    .slice(0, 250);
}

export const steadfastAdapter: CarrierAdapter = {
  provider: "steadfast",

  supports({ originCountry, destinationCountry }) {
    if (!carrierSupportsOrigin("steadfast", originCountry)) return false;
    if (destinationCountry && destinationCountry.toUpperCase() !== "BD") {
      return false;
    }
    return true;
  },

  async getRates(_ctx, request): Promise<CarrierRateQuote[]> {
    const currency = request.cod?.currency || request.declaredValue?.currency || "BDT";
    const shippingAmount = roundMoney(request.shippingAmount ?? 0);
    return [
      {
        provider: "steadfast",
        rateId: `steadfast_standard_${sanitizeInvoice(request.reference, request.orderNumber)}`,
        carrierName: "Steadfast Courier",
        serviceName: "Steadfast Standard Delivery",
        serviceToken: "steadfast_standard",
        amount: shippingAmount,
        currency,
        estimatedDays: 2,
        attributes: ["BESTVALUE"],
      },
    ];
  },

  async purchaseLabel(ctx, { quote, request, resume, onProgress }): Promise<CarrierLabel> {
    if (resume?.trackingNumber && resume?.providerTransactionId) {
      return {
        transactionId: resume.providerTransactionId,
        trackingNumber: resume.trackingNumber,
        trackingUrl: `https://steadfast.com.bd/t/${encodeURIComponent(resume.trackingNumber)}`,
        labelUrl: resume.labelUrl || "",
        labelFormat: "PDF",
        carrierName: "Steadfast Courier",
        serviceName: quote.serviceName,
        amount: quote.amount,
        currency: quote.currency,
      };
    }

    const auth = requireAuth(ctx);
    const recipientPhone = normalizeBdPhone(request.shipTo.phone);
    if (!/^01[3-9]\d{8}$/.test(recipientPhone)) {
      throw new CarrierError({
        provider: "steadfast",
        code: CARRIER_ERROR_CODES.ADDRESS_NOT_CARRIER_READY,
        message:
          "Steadfast requires a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX).",
        permanent: true,
        fields: ["phone"],
      });
    }

    const recipientAddress = buildRecipientAddress(request);
    if (!recipientAddress) {
      throw new CarrierError({
        provider: "steadfast",
        code: CARRIER_ERROR_CODES.ADDRESS_NOT_CARRIER_READY,
        message: "Recipient delivery address is required for Steadfast.",
        permanent: true,
        fields: ["street1"],
      });
    }

    const invoice = sanitizeInvoice(request.reference, request.orderNumber);
    const codAmount = Math.max(0, Math.round(request.cod?.amount ?? 0));

    const res = await steadfastCreateOrder(auth, {
      invoice,
      recipient_name: (request.shipTo.name || "Customer").slice(0, 100),
      recipient_phone: recipientPhone,
      recipient_address: recipientAddress,
      cod_amount: codAmount,
      note: buildOrderNote(request),
    });

    const consignment = res.consignment;
    if (!consignment?.consignment_id) {
      throw new CarrierError({
        provider: "steadfast",
        code: "CONS_CREATE_FAILED",
        message: res.message || "Steadfast did not return a consignment ID.",
        permanent: false,
      });
    }

    const trackingNumber =
      consignment.tracking_code || String(consignment.consignment_id);
    const transactionId = String(consignment.consignment_id);

    if (onProgress) {
      await onProgress({
        providerOrderId: transactionId,
        providerTransactionId: transactionId,
        trackingNumber,
      }).catch(() => {});
    }

    return {
      transactionId,
      trackingNumber,
      trackingUrl: `https://steadfast.com.bd/t/${encodeURIComponent(trackingNumber)}`,
      labelUrl: "",
      labelFormat: "PDF",
      carrierName: "Steadfast Courier",
      serviceName: quote.serviceName,
      amount: quote.amount,
      currency: quote.currency,
    };
  },

  async track(ctx, { trackingNumber, shipmentId }): Promise<CarrierTracking> {
    const auth = requireAuth(ctx);
    const res =
      shipmentId && /^\d+$/.test(shipmentId)
        ? await steadfastStatusByCid(auth, shipmentId)
        : await steadfastStatusByTrackingCode(auth, trackingNumber);

    const providerStatus = res.delivery_status || "unknown";
    const status = normalizeSteadfastStatus(providerStatus);

    return {
      status,
      events: [
        {
          at: new Date(),
          status,
          providerStatus,
          description: `Steadfast delivery status: ${providerStatus.replace(/_/g, " ")}`,
        },
      ],
    };
  },

  async voidLabel() {
    return {
      refunded: false,
      state: "manual_cancel_required",
    };
  },

  async testConnection(ctx) {
    const auth = requireAuth(ctx);
    const res = await steadfastGetBalance(auth);
    const balance =
      typeof res.current_balance === "number"
        ? `Balance: ৳${res.current_balance}`
        : "Connected";
    return {
      ok: true,
      account: balance,
      mode: "live",
    };
  },

  classify(error: unknown): CarrierFailure | undefined {
    if (error instanceof CarrierError && error.provider === "steadfast") {
      return error.toFailure();
    }
    return undefined;
  },

  parseWebhook({ rawBody }): CarrierWebhookEnvelope | null {
    try {
      const payload = JSON.parse(rawBody) as Record<string, unknown>;
      const consignmentId = payload.consignment_id ?? payload.cid;
      const trackingCode = payload.tracking_code;
      const status = payload.status ?? payload.delivery_status;
      if (!consignmentId && !trackingCode) return null;
      return {
        provider: "steadfast",
        eventId: `steadfast-${consignmentId || trackingCode}-${status || "update"}`,
        type: String(status || "tracking_updated"),
        objectId: consignmentId ? String(consignmentId) : undefined,
        trackingNumber: trackingCode ? String(trackingCode) : undefined,
        transactionId: consignmentId ? String(consignmentId) : undefined,
      };
    } catch {
      return null;
    }
  },
};
