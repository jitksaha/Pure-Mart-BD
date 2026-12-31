import "server-only";

const AMAR_SMS_BASE = "https://portal.amarsms.com";
const REQUEST_TIMEOUT_MS = 15_000;

export interface AmarSmsConfig {
  apiToken: string;
  sid: string;
}

export class AmarSmsError extends Error {
  readonly code?: string;
  readonly permanent: boolean;

  constructor(message: string, options?: { code?: string; permanent?: boolean }) {
    super(message);
    this.name = "AmarSmsError";
    this.code = options?.code;
    this.permanent = options?.permanent ?? false;
  }
}

/**
 * Normalizes a phone number into AmarSMS's `8801XXXXXXXXX` format for
 * Bangladesh numbers while preserving international digits.
 */
export function formatAmarSmsRecipient(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

/**
 * Generates a compact, strictly alphanumeric `csms_id` (12 chars, `[A-Za-z0-9]`)
 * as required by `POST /api/v1/sms/send` and compatible with upstream carriers.
 */
export function buildAmarSmsCsmsId(_seed?: string): string {
  const ts = Date.now().toString(36).toUpperCase().slice(-6);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `PM${ts}${rand}`.slice(0, 12);
}

export async function sendAmarSms(
  config: AmarSmsConfig,
  params: { to: string; body: string; csmsId?: string },
): Promise<{ transId: string; csmsId: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const csmsId = buildAmarSmsCsmsId(params.csmsId);

  try {
    const res = await fetch(`${AMAR_SMS_BASE}/api/v1/sms/send`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.apiToken.trim()}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sid: config.sid.trim().slice(0, 50),
        msisdn: formatAmarSmsRecipient(params.to).slice(0, 20),
        sms: params.body.slice(0, 1000),
        csms_id: csmsId,
      }),
    });

    const json = (await res.json().catch(() => null)) as {
      status?: string;
      status_code?: number;
      message?: string;
      smsinfo?: Array<{ trans_id?: string; csms_id?: string }>;
    } | null;

    const statusCode = json?.status_code ?? res.status;
    if (!res.ok || !json || json.status !== "SUCCESS") {
      const permanent =
        statusCode !== 429 && statusCode >= 400 && statusCode < 500;
      throw new AmarSmsError(
        json?.message || `AmarSMS HTTP ${res.status}`,
        {
          code: String(statusCode || res.status),
          permanent,
        },
      );
    }

    return {
      transId: String(json.smsinfo?.[0]?.trans_id ?? csmsId),
      csmsId: String(json.smsinfo?.[0]?.csms_id ?? csmsId),
    };
  } catch (err) {
    if (err instanceof AmarSmsError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AmarSmsError("AmarSMS request timed out", {
        permanent: false,
      });
    }
    throw new AmarSmsError(
      err instanceof Error ? err.message : "Network error sending AmarSMS",
      { permanent: false },
    );
  } finally {
    clearTimeout(timer);
  }
}
