import "server-only";

export type SslCommerzMode = "sandbox" | "live";

/**
 * Currencies supported by SSLCommerz (Bangladesh's primary payment gateway).
 * BDT is the primary settlement currency; international cards also support
 * major foreign currencies when enabled on the merchant's SSLCommerz store.
 */
export const SSLCOMMERZ_CURRENCIES: ReadonlySet<string> = new Set([
  "BDT",
  "USD",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
]);

export interface SslCommerzCredentials {
  storeId: string;
  storePassword: string;
  mode: SslCommerzMode;
}

export function getSslCommerzBaseUrl(mode: SslCommerzMode): string {
  return mode === "live"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
}

export interface SslCommerzChannelOption {
  name: string;
  type: string;
  logo?: string;
  gw: string;
  redirectGatewayURL: string;
}

export interface SslCommerzInitParams {
  storeId: string;
  storePassword: string;
  mode: SslCommerzMode;
  totalAmount: number;
  currency: string;
  tranId: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerPostcode?: string;
  customerCountry?: string;
  productName: string;
  productCategory?: string;
  productProfile?: string;
  shippingMethod?: string;
  valueA?: string;
}

export interface SslCommerzInitResponse {
  status: string;
  failedreason?: string;
  sessionkey?: string;
  GatewayPageURL?: string;
  redirectGatewayURL?: string;
  /** Resolved fast hosted checkout URL (`redirectGatewayURL` preferred over `GatewayPageURL`). */
  checkoutUrl: string;
  desc?: SslCommerzChannelOption[];
}

/**
 * Initialize an SSLCommerz v4 hosted checkout session (`POST /gwprocess/v4/api.php`).
 * Prefers `redirectGatewayURL` (`securepay.sslcommerz.com/gwprocess/v4/gw.php?...`)
 * because `pay.sslcommerz.com` (`GatewayPageURL`) can intermittently time out.
 */
export async function initSslCommerzSession(
  params: SslCommerzInitParams,
): Promise<SslCommerzInitResponse> {
  const baseUrl = getSslCommerzBaseUrl(params.mode);
  const body = new URLSearchParams({
    store_id: params.storeId,
    store_passwd: params.storePassword,
    total_amount: params.totalAmount.toFixed(2),
    currency: params.currency.toUpperCase() || "BDT",
    tran_id: params.tranId,
    success_url: params.successUrl,
    fail_url: params.failUrl,
    cancel_url: params.cancelUrl,
    ipn_url: params.ipnUrl,
    shipping_method: params.shippingMethod || "Courier",
    product_name: params.productName.slice(0, 250) || "Pure Mart BD Order",
    product_category: params.productCategory || "General",
    product_profile: params.productProfile || "physical-goods",
    cus_name: params.customerName || "Customer",
    cus_email: params.customerEmail || "customer@puremartbd.com",
    cus_add1: params.customerAddress || "Dhaka",
    cus_city: params.customerCity || "Dhaka",
    cus_postcode: params.customerPostcode || "1200",
    cus_country: params.customerCountry || "Bangladesh",
    cus_phone: params.customerPhone || "01700000000",
    ship_name: params.customerName || "Customer",
    ship_add1: params.customerAddress || "Dhaka",
    ship_city: params.customerCity || "Dhaka",
    ship_postcode: params.customerPostcode || "1200",
    ship_country: params.customerCountry || "Bangladesh",
    ...(params.valueA ? { value_a: params.valueA } : {}),
  });

  const res = await fetch(`${baseUrl}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  const json = (await res.json().catch(() => null)) as
    | (Omit<SslCommerzInitResponse, "checkoutUrl">)
    | null;
  const checkoutUrl =
    (json?.redirectGatewayURL && json.redirectGatewayURL.trim()) ||
    (json?.GatewayPageURL && json.GatewayPageURL.trim()) ||
    "";

  if (!res.ok || !json || json.status !== "SUCCESS" || !checkoutUrl) {
    throw new Error(
      json?.failedreason ||
        `SSLCommerz session initialization failed (HTTP ${res.status})`,
    );
  }

  return {
    ...json,
    checkoutUrl,
  };
}

export interface SslCommerzValidationResponse {
  status: string;
  tran_date?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  store_amount?: string;
  currency?: string;
  currency_amount?: string;
  bank_tran_id?: string;
  card_type?: string;
  card_no?: string;
  card_issuer?: string;
  card_brand?: string;
  value_a?: string;
  error?: string;
  failedreason?: string;
}

/**
 * Validate a completed SSLCommerz transaction server-to-server via
 * `GET /validator/api/validationserverAPI.php`.
 */
export async function validateSslCommerzTransaction(params: {
  storeId: string;
  storePassword: string;
  mode: SslCommerzMode;
  valId: string;
}): Promise<SslCommerzValidationResponse> {
  const baseUrl = getSslCommerzBaseUrl(params.mode);
  const query = new URLSearchParams({
    val_id: params.valId,
    store_id: params.storeId,
    store_passwd: params.storePassword,
    v: "1",
    format: "json",
  });

  const res = await fetch(
    `${baseUrl}/validator/api/validationserverAPI.php?${query.toString()}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );

  const json = (await res.json().catch(() => null)) as
    | SslCommerzValidationResponse
    | null;
  if (!res.ok || !json) {
    throw new Error(`SSLCommerz validation failed (HTTP ${res.status})`);
  }
  return json;
}

/**
 * Verify that an SSLCommerz validation response is paid and matches the order
 * amount and transaction ID.
 */
export function verifySslCommerzAmountAndStatus(params: {
  verified: SslCommerzValidationResponse;
  expectedAmount: number;
  tranId?: string;
}): boolean {
  const { verified, expectedAmount, tranId } = params;
  const validStatus =
    verified.status === "VALID" || verified.status === "VALIDATED";
  if (!validStatus) return false;

  const verifiedAmount = Number(
    verified.currency_amount || verified.amount || 0,
  );
  if (verifiedAmount + 0.01 < expectedAmount) return false;

  if (tranId && verified.tran_id && verified.tran_id !== tranId) {
    return false;
  }
  return true;
}

/**
 * Test SSLCommerz Store ID and Store Password against the validation endpoint.
 */
export async function testSslCommerzCredentials(params: {
  storeId: string;
  storePassword: string;
  mode: SslCommerzMode;
}): Promise<void> {
  if (!params.storeId.trim() || !params.storePassword.trim()) {
    throw new Error("SSLCommerz Store ID and Store Password are required");
  }
  const res = await validateSslCommerzTransaction({
    storeId: params.storeId.trim(),
    storePassword: params.storePassword.trim(),
    mode: params.mode,
    valId: "0",
  });
  const reason = String(res.failedreason || res.error || "").toLowerCase();
  if (
    res.status === "FAILED" ||
    reason.includes("store") ||
    reason.includes("credential") ||
    reason.includes("auth") ||
    reason.includes("invalid store") ||
    reason.includes("password")
  ) {
    throw new Error(
      res.failedreason || res.error || "Invalid SSLCommerz store credentials",
    );
  }
}
