export const DEFAULT_SMS_CHAR_LIMIT = 160;
export const EXTENDED_SMS_CHAR_LIMIT = 1000;

export function resolveSmsCharLimit(allowLongSms?: boolean): number {
  return allowLongSms ? EXTENDED_SMS_CHAR_LIMIT : DEFAULT_SMS_CHAR_LIMIT;
}

export const SMS_TEMPLATE_EVENTS = [
  "otpLogin",
  "orderPlaced",
  "orderProcessing",
  "orderShipped",
  "orderDelivered",
  "orderCancelled",
] as const;

export type SmsTemplateEvent = (typeof SMS_TEMPLATE_EVENTS)[number];

export interface SmsTemplateConfig {
  enabled: boolean;
  body: string;
}

export type SmsTemplatesMap = Record<SmsTemplateEvent, SmsTemplateConfig>;

export const SMS_TEMPLATE_META: Record<
  SmsTemplateEvent,
  {
    label: string;
    description: string;
    placeholders: string[];
    defaultEnabled: boolean;
    defaultBody: string;
  }
> = {
  otpLogin: {
    label: "OTP Login / Verification",
    description: "Sent when a customer requests a one-time SMS login code.",
    placeholders: ["{storeName}", "{otp}", "{expiresMinutes}"],
    defaultEnabled: true,
    defaultBody:
      "{storeName}: লগইন OTP কোড {otp}। মেয়াদ {expiresMinutes} মিনিট। কারো সাথে শেয়ার করবেন না।",
  },
  orderPlaced: {
    label: "Order Placed",
    description: "Sent automatically when a new order is placed.",
    placeholders: [
      "{storeName}",
      "{customerName}",
      "{orderNumber}",
      "{total}",
      "{trackingLink}",
    ],
    defaultEnabled: true,
    defaultBody:
      "{storeName}: প্রিয় {customerName}, অর্ডার #{orderNumber} (মোট {total}৳) গৃহীত হয়েছে। ট্র্যাকিং: {trackingLink}",
  },
  orderProcessing: {
    label: "Order Processing",
    description: "Sent when an order moves to processing.",
    placeholders: ["{storeName}", "{customerName}", "{orderNumber}", "{trackingLink}"],
    defaultEnabled: false,
    defaultBody:
      "{storeName}: প্রিয় {customerName}, অর্ডার #{orderNumber} প্রসেসিং হচ্ছে। ট্র্যাকিং: {trackingLink}",
  },
  orderShipped: {
    label: "Order Shipped / Dispatched",
    description: "Sent when an order is handed over to courier or marked shipped.",
    placeholders: [
      "{storeName}",
      "{customerName}",
      "{orderNumber}",
      "{trackingNumber}",
      "{trackingLink}",
    ],
    defaultEnabled: true,
    defaultBody:
      "{storeName}: প্রিয় {customerName}, অর্ডার #{orderNumber} কুরিয়ারে পাঠানো হয়েছে! ট্র্যাকিং: {trackingLink}",
  },
  orderDelivered: {
    label: "Order Delivered",
    description: "Sent when an order is marked delivered.",
    placeholders: ["{storeName}", "{customerName}", "{orderNumber}", "{trackingLink}"],
    defaultEnabled: true,
    defaultBody:
      "{storeName}: প্রিয় {customerName}, অর্ডার #{orderNumber} ডেলিভারি সম্পন্ন হয়েছে। ধন্যবাদ!",
  },
  orderCancelled: {
    label: "Order Cancelled",
    description: "Sent when an order is cancelled.",
    placeholders: ["{storeName}", "{customerName}", "{orderNumber}", "{trackingLink}"],
    defaultEnabled: false,
    defaultBody:
      "{storeName}: প্রিয় {customerName}, অর্ডার #{orderNumber} বাতিল করা হয়েছে। যোগাযোগ করুন।",
  },
};

export function defaultSmsTemplates(): SmsTemplatesMap {
  return {
    otpLogin: {
      enabled: SMS_TEMPLATE_META.otpLogin.defaultEnabled,
      body: SMS_TEMPLATE_META.otpLogin.defaultBody,
    },
    orderPlaced: {
      enabled: SMS_TEMPLATE_META.orderPlaced.defaultEnabled,
      body: SMS_TEMPLATE_META.orderPlaced.defaultBody,
    },
    orderProcessing: {
      enabled: SMS_TEMPLATE_META.orderProcessing.defaultEnabled,
      body: SMS_TEMPLATE_META.orderProcessing.defaultBody,
    },
    orderShipped: {
      enabled: SMS_TEMPLATE_META.orderShipped.defaultEnabled,
      body: SMS_TEMPLATE_META.orderShipped.defaultBody,
    },
    orderDelivered: {
      enabled: SMS_TEMPLATE_META.orderDelivered.defaultEnabled,
      body: SMS_TEMPLATE_META.orderDelivered.defaultBody,
    },
    orderCancelled: {
      enabled: SMS_TEMPLATE_META.orderCancelled.defaultEnabled,
      body: SMS_TEMPLATE_META.orderCancelled.defaultBody,
    },
  };
}

export function resolveSmsTemplate(
  templates: Partial<Record<SmsTemplateEvent, Partial<SmsTemplateConfig>>> | undefined,
  event: SmsTemplateEvent,
): SmsTemplateConfig {
  const fallback = SMS_TEMPLATE_META[event];
  const entry = templates?.[event];
  return {
    enabled:
      typeof entry?.enabled === "boolean"
        ? entry.enabled
        : fallback.defaultEnabled,
    body:
      typeof entry?.body === "string" && entry.body.trim()
        ? entry.body
        : fallback.defaultBody,
  };
}

export function renderSmsTemplate(
  template: string,
  vars: Record<string, string | number | undefined | null>,
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
    const val = vars[key];
    return val === undefined || val === null ? "" : String(val);
  });
}
