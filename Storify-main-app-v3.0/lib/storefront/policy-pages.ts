import type { getStorefrontSettings } from "@/lib/storefront/storefront-settings";

export type StorefrontSettingsData = Awaited<
  ReturnType<typeof getStorefrontSettings>
>;

export interface PolicyItemSummary {
  slug: string;
  title: string;
  description: string;
  category: "legal" | "commerce" | "accessibility" | "custom";
}

export type ResolvedPolicyPage =
  | {
      kind: "returns";
      slug: string;
      title: string;
      description: string;
    }
  | {
      kind: "content";
      slug: string;
      title: string;
      description: string;
      content: string;
    };

const POLICY_HANDLE_PATTERN =
  /(policy|policies|terms|privacy|refund|return|shipping|delivery|cookie|legal|warranty|gdpr|compliance|safety|exchange|replacement|cancellation|payment)/i;

function buildDefaultShippingContent(settings: StorefrontSettingsData): string {
  const { storeName, storeEmail, storePhone, returnWindowDays } = settings;
  const contactLine = [
    storeEmail ? `email at ${storeEmail}` : "",
    storePhone ? `phone at ${storePhone}` : "",
  ]
    .filter(Boolean)
    .join(" or ");

  return `
    <h2>Shipping &amp; Delivery Overview</h2>
    <p>At <strong>${storeName}</strong>, we process and dispatch orders promptly so your products arrive safely and on time.</p>
    <h3>Delivery Coverage &amp; Timeframes</h3>
    <ul>
      <li><strong>Inside Dhaka:</strong> Standard delivery typically arrives within 2–3 business days; Express delivery within 1 business day.</li>
      <li><strong>Outside Dhaka:</strong> Nationwide delivery across Bangladesh typically arrives within 3–5 business days via our trusted courier partners.</li>
    </ul>
    <h3>Shipping Charges</h3>
    <p>Applicable delivery charges are calculated and displayed transparently at checkout based on your delivery zone and selected shipping method before you confirm your order.</p>
    <h3>Order Tracking &amp; Inspection</h3>
    <p>Once your order is dispatched, you can track its live status anytime using the <strong>Track Order</strong> page with your order number, phone number, or email.</p>
    ${
      returnWindowDays
        ? `<p>If an item arrives damaged or incorrect, please review our Return &amp; Refund Policy (within ${returnWindowDays} days of delivery) or contact us${contactLine ? ` via ${contactLine}` : ""}.</p>`
        : `<p>If you need help with a delivery, please contact us${contactLine ? ` via ${contactLine}` : ""}.</p>`
    }
  `.trim();
}

/** Returns all visible policy items for the /policy parent hub and sub-nav. */
export function getPolicyCatalog(
  settings: StorefrontSettingsData,
): PolicyItemSummary[] {
  const { contentPages } = settings;
  const items: PolicyItemSummary[] = [];

  if (contentPages.terms.visible) {
    items.push({
      slug: "terms",
      title: contentPages.terms.title || "Terms & Conditions",
      description:
        "Rules, user responsibilities, and terms governing purchases and use of our store.",
      category: "legal",
    });
  }

  if (contentPages.privacy.visible) {
    items.push({
      slug: "privacy",
      title: contentPages.privacy.title || "Privacy Policy",
      description:
        "How we collect, use, protect, and respect your personal information.",
      category: "legal",
    });
  }

  if (contentPages.returns.visible) {
    items.push({
      slug: "refund-return",
      title: contentPages.returns.title || "Return & Refund Policy",
      description:
        "Eligibility, timelines, and instructions for returns, cancellations, and refunds.",
      category: "commerce",
    });
  }

  const customShipping = contentPages.customPages.find(
    (p) =>
      p.visible &&
      (p.handle === "shipping-delivery" || p.handle === "shipping-policy"),
  );
  items.push({
    slug: "shipping-delivery",
    title: customShipping?.title || "Shipping & Delivery Policy",
    description:
      "Delivery coverage, estimated timelines, shipping rates, and order tracking details.",
    category: "commerce",
  });

  if (contentPages.cookies.visible) {
    items.push({
      slug: "cookies",
      title: contentPages.cookies.title || "Cookie Policy",
      description:
        "Information about cookies and similar technologies used on our website.",
      category: "legal",
    });
  }

  if (contentPages.accessibility.visible) {
    items.push({
      slug: "accessibility",
      title: contentPages.accessibility.title || "Accessibility",
      description:
        "Our commitment to ensuring an accessible shopping experience for everyone.",
      category: "accessibility",
    });
  }

  // Include any future policy-related custom pages authored in Admin -> Pages.
  for (const page of contentPages.customPages) {
    if (!page.visible) continue;
    if (
      page.handle === "shipping-delivery" ||
      page.handle === "shipping-policy" ||
      page.handle === "refund-return"
    ) {
      continue;
    }
    if (!POLICY_HANDLE_PATTERN.test(page.handle)) continue;
    items.push({
      slug: page.handle,
      title: page.title,
      description: `Store policy information for ${page.title}.`,
      category: "custom",
    });
  }

  return items;
}

/** Resolves a /p/[slug] sub-page from built-in policies, aliases, or customPages. */
export function resolvePolicySubPage(
  rawSlug: string,
  settings: StorefrontSettingsData,
): ResolvedPolicyPage | null {
  const slug = rawSlug.trim().toLowerCase();
  const { contentPages, storeName } = settings;

  if (slug === "terms" || slug === "terms-and-conditions") {
    if (!contentPages.terms.visible) return null;
    return {
      kind: "content",
      slug: "terms",
      title: contentPages.terms.title || "Terms & Conditions",
      description: `Terms & Conditions for shopping at ${storeName}.`,
      content: contentPages.terms.content,
    };
  }

  if (slug === "privacy" || slug === "privacy-policy") {
    if (!contentPages.privacy.visible) return null;
    return {
      kind: "content",
      slug: "privacy",
      title: contentPages.privacy.title || "Privacy Policy",
      description: `Privacy Policy for ${storeName}.`,
      content: contentPages.privacy.content,
    };
  }

  if (
    slug === "refund-return" ||
    slug === "returns" ||
    slug === "return-and-refund-policy" ||
    slug === "refund-policy" ||
    slug === "refund"
  ) {
    if (!contentPages.returns.visible) return null;
    const customReturns = contentPages.customPages.find(
      (p) => p.visible && p.handle === "refund-return",
    );
    if (customReturns?.content?.trim()) {
      return {
        kind: "content",
        slug: "refund-return",
        title: customReturns.title || contentPages.returns.title || "Return & Refund Policy",
        description: `Return and refund eligibility and timelines at ${storeName}.`,
        content: customReturns.content,
      };
    }
    return {
      kind: "returns",
      slug: "refund-return",
      title: contentPages.returns.title || "Return & Refund Policy",
      description: `Return and refund eligibility and timelines at ${storeName}.`,
    };
  }

  if (
    slug === "shipping-delivery" ||
    slug === "shipping-policy" ||
    slug === "shipping" ||
    slug === "delivery-policy"
  ) {
    const customShipping = contentPages.customPages.find(
      (p) =>
        p.visible &&
        (p.handle === "shipping-delivery" || p.handle === "shipping-policy"),
    );
    return {
      kind: "content",
      slug: "shipping-delivery",
      title: customShipping?.title || "Shipping & Delivery Policy",
      description: `Shipping and delivery policy for ${storeName}.`,
      content: customShipping?.content || buildDefaultShippingContent(settings),
    };
  }

  if (slug === "cookies" || slug === "cookie-policy") {
    if (!contentPages.cookies.visible) return null;
    return {
      kind: "content",
      slug: "cookies",
      title: contentPages.cookies.title || "Cookie Policy",
      description: `Cookie Policy for ${storeName}.`,
      content: contentPages.cookies.content,
    };
  }

  if (slug === "accessibility") {
    if (!contentPages.accessibility.visible) return null;
    return {
      kind: "content",
      slug: "accessibility",
      title: contentPages.accessibility.title || "Accessibility",
      description: `Accessibility statement for ${storeName}.`,
      content: contentPages.accessibility.content,
    };
  }

  const custom = contentPages.customPages.find(
    (p) => p.visible && p.handle.toLowerCase() === slug,
  );
  if (custom) {
    return {
      kind: "content",
      slug: custom.handle,
      title: custom.title,
      description: `${custom.title} — ${storeName}`,
      content: custom.content,
    };
  }

  return null;
}
