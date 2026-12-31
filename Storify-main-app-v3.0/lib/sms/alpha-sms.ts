import "server-only";

const ALPHA_SMS_BASE = "https://api.sms.net.bd";
const REQUEST_TIMEOUT_MS = 15_000;

export interface AlphaSmsConfig {
  apiKey: string;
  senderId?: string;
}

export class AlphaSmsError extends Error {
  readonly code?: string;
  readonly permanent: boolean;

  constructor(message: string, options?: { code?: string; permanent?: boolean }) {
    super(message);
    this.name = "AlphaSmsError";
    this.code = options?.code;
    this.permanent = options?.permanent ?? false;
  }
}

/**
 * Normalizes a phone number into Alpha SMS's preferred `8801XXXXXXXXX` format
 * for Bangladesh numbers while preserving international digits.
 */
export function formatAlphaSmsRecipient(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

export async function sendAlphaSms(
  config: AlphaSmsConfig,
  params: { to: string; body: string },
): Promise<{ requestId: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const form = new URLSearchParams();
    form.set("api_key", config.apiKey.trim());
    form.set("msg", params.body);
    form.set("to", formatAlphaSmsRecipient(params.to));
    if (config.senderId?.trim()) {
      form.set("sender_id", config.senderId.trim());
    }

    const res = await fetch(`${ALPHA_SMS_BASE}/sendsms`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: form.toString(),
    });

    const json = (await res.json().catch(() => null)) as {
      error?: number;
      msg?: string;
      data?: { request_id?: number | string };
    } | null;

    if (!res.ok || !json) {
      throw new AlphaSmsError(
        json?.msg || `Alpha SMS HTTP ${res.status}`,
        { permanent: res.status >= 400 && res.status < 500 },
      );
    }

    if (json.error !== 0) {
      throw new AlphaSmsError(json.msg || "Alpha SMS rejected the message", {
        code: String(json.error ?? ""),
        permanent: true,
      });
    }

    return {
      requestId: String(json.data?.request_id ?? Date.now()),
    };
  } catch (err) {
    if (err instanceof AlphaSmsError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AlphaSmsError("Alpha SMS request timed out", {
        permanent: false,
      });
    }
    throw new AlphaSmsError(
      err instanceof Error ? err.message : "Network error sending Alpha SMS",
      { permanent: false },
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function getAlphaSmsBalance(apiKey: string): Promise<{
  balance: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(
      `${ALPHA_SMS_BASE}/user/balance/?api_key=${encodeURIComponent(apiKey.trim())}`,
      { method: "GET", signal: controller.signal, headers: { Accept: "application/json" } },
    );
    const json = (await res.json().catch(() => null)) as {
      error?: number;
      msg?: string;
      data?: { balance?: string | number };
    } | null;

    if (!res.ok || !json || json.error !== 0) {
      throw new AlphaSmsError(
        json?.msg || `Alpha SMS balance check failed (${res.status})`,
        { permanent: true },
      );
    }
    return { balance: String(json.data?.balance ?? "0") };
  } finally {
    clearTimeout(timer);
  }
}

export async function getAlphaSmsReport(
  apiKey: string,
  requestId: string,
): Promise<{
  requestStatus?: string;
  recipientStatus?: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `${ALPHA_SMS_BASE}/report/request/${encodeURIComponent(requestId)}/?api_key=${encodeURIComponent(apiKey.trim())}`,
      { method: "GET", signal: controller.signal, headers: { Accept: "application/json" } },
    );
    const json = (await res.json().catch(() => null)) as {
      error?: number;
      data?: {
        request_status?: string;
        recipients?: Array<{ status?: string }>;
      };
    } | null;
    if (!res.ok || !json || json.error !== 0) return {};
    return {
      requestStatus: json.data?.request_status,
      recipientStatus: json.data?.recipients?.[0]?.status,
    };
  } finally {
    clearTimeout(timer);
  }
}
