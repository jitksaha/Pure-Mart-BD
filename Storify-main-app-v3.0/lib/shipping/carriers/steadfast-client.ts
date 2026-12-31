import "server-only";

import { CARRIER_ERROR_CODES, CarrierError } from "./errors";

const STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";
const REQUEST_TIMEOUT_MS = 15_000;

export interface SteadfastAuth {
  apiKey: string;
  secretKey: string;
}

export interface SteadfastCreateOrderPayload {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
}

export interface SteadfastConsignment {
  consignment_id: number;
  invoice: string;
  tracking_code: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  status: string;
  note?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SteadfastCreateOrderResponse {
  status: number;
  message?: string;
  consignment?: SteadfastConsignment;
}

export interface SteadfastStatusResponse {
  status: number;
  delivery_status?: string;
  message?: string;
}

export interface SteadfastBalanceResponse {
  status: number;
  current_balance?: number;
  message?: string;
}

async function steadfastRequest<T>(
  auth: SteadfastAuth,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${STEADFAST_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Api-Key": auth.apiKey.trim(),
        "Secret-Key": auth.secretKey.trim(),
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init.headers || {}),
      },
    });

    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      json = null;
    }

    if (res.status === 401 || res.status === 403) {
      throw new CarrierError({
        provider: "steadfast",
        code: CARRIER_ERROR_CODES.AUTH_FAILED,
        message:
          (typeof json?.message === "string" && json.message) ||
          "Steadfast rejected the Api-Key or Secret-Key.",
        permanent: true,
        authFailure: true,
        status: res.status,
      });
    }

    if (res.status === 429) {
      throw new CarrierError({
        provider: "steadfast",
        code: "RATE_LIMITED",
        message: "Steadfast rate limit reached. Please retry shortly.",
        permanent: false,
        status: 429,
        retryAfterSeconds: 30,
      });
    }

    if (!res.ok) {
      const errorsObj =
        json?.errors && typeof json.errors === "object"
          ? Object.values(json.errors as Record<string, unknown>)
              .flat()
              .filter((v): v is string => typeof v === "string")
              .join("; ")
          : "";
      const detail =
        errorsObj ||
        (typeof json?.message === "string" && json.message) ||
        `Steadfast API error (${res.status})`;

      throw new CarrierError({
        provider: "steadfast",
        code: res.status >= 500 ? "PROVIDER_UNAVAILABLE" : "VALIDATION_ERROR",
        message: detail,
        permanent: res.status >= 400 && res.status < 500,
        status: res.status,
      });
    }

    if (
      json &&
      typeof json.status === "number" &&
      json.status !== 200 &&
      json.status !== 201
    ) {
      const detail =
        (typeof json.message === "string" && json.message) ||
        `Steadfast returned status ${json.status}`;
      throw new CarrierError({
        provider: "steadfast",
        code: json.status === 401 ? CARRIER_ERROR_CODES.AUTH_FAILED : "VALIDATION_ERROR",
        message: detail,
        permanent: true,
        authFailure: json.status === 401,
        status: json.status,
      });
    }

    return (json ?? {}) as T;
  } catch (err) {
    if (err instanceof CarrierError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new CarrierError({
        provider: "steadfast",
        code: "TIMEOUT",
        message: "Steadfast API request timed out",
        permanent: false,
      });
    }
    throw new CarrierError({
      provider: "steadfast",
      code: "NETWORK_ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Network error communicating with Steadfast",
      permanent: false,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function steadfastGetBalance(
  auth: SteadfastAuth,
): Promise<SteadfastBalanceResponse> {
  return steadfastRequest<SteadfastBalanceResponse>(auth, "/get_balance", {
    method: "GET",
  });
}

export async function steadfastCreateOrder(
  auth: SteadfastAuth,
  payload: SteadfastCreateOrderPayload,
): Promise<SteadfastCreateOrderResponse> {
  return steadfastRequest<SteadfastCreateOrderResponse>(auth, "/create_order", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function steadfastStatusByCid(
  auth: SteadfastAuth,
  cid: string,
): Promise<SteadfastStatusResponse> {
  return steadfastRequest<SteadfastStatusResponse>(
    auth,
    `/status_by_cid/${encodeURIComponent(cid)}`,
    { method: "GET" },
  );
}

export async function steadfastStatusByInvoice(
  auth: SteadfastAuth,
  invoice: string,
): Promise<SteadfastStatusResponse> {
  return steadfastRequest<SteadfastStatusResponse>(
    auth,
    `/status_by_invoice/${encodeURIComponent(invoice)}`,
    { method: "GET" },
  );
}

export async function steadfastStatusByTrackingCode(
  auth: SteadfastAuth,
  trackingCode: string,
): Promise<SteadfastStatusResponse> {
  return steadfastRequest<SteadfastStatusResponse>(
    auth,
    `/status_by_trackingcode/${encodeURIComponent(trackingCode)}`,
    { method: "GET" },
  );
}
