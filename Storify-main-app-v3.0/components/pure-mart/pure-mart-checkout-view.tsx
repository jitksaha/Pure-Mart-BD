"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import {
  Banknote,
  Check,
  ChevronRight,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useCurrency } from "@/providers/currency-provider";
import { toast } from "@/components/ui/toast-notification";
import { AddressFields, type AddressFormValues } from "./address-fields";

type PaymentChoice =
  | "cod"
  | "sslcommerz"
  | "card"
  | "paypal"
  | "paystack"
  | "pesapal";

const CHECKOUT_DRAFT_STORAGE_KEY = "puremart_checkout_draft_v1";

interface PaymentGatewayOption {
  id: PaymentChoice;
  label: string;
  kind: "cod" | "card";
}

interface SslCommerzChannel {
  name: string;
  type: string;
  logo?: string;
  gw: string;
  redirectGatewayURL: string;
}

interface CheckoutShippingOption {
  id: string;
  name: string;
  cost: number;
  deliveryDays?: { min: number; max: number };
}

const createEmptyAddress = (name = "", email = ""): AddressFormValues => ({
  fullName: name,
  phone: "",
  email,
  street: "",
  district: "Dhaka",
  thana: "",
});

const isValidBdPhone = (phone: string) => {
  const digitsOnly = phone.replace(/\D/g, "");
  return /^(?:88)?01[3-9]\d{8}$/.test(digitsOnly);
};

const toAddressPayload = (addr: AddressFormValues) => {
  const fullName = addr.fullName.trim();
  const parts = fullName.split(/\s+/);
  const firstName = parts[0] || fullName;
  const lastName = parts.slice(1).join(" ") || firstName;
  return {
    fullName,
    firstName,
    lastName,
    phone: addr.phone.trim().startsWith("88")
      ? addr.phone.trim()
      : `88${addr.phone.trim()}`,
    street: addr.street.trim(),
    city: addr.thana.trim() || addr.district.trim(),
    state: addr.district.trim(),
    postalCode: "1200",
    country: "Bangladesh",
  };
};

export function PureMartCheckoutView() {
  const router = useRouter();
  const { items, subtotal, isLoading, updateItem, removeItem, refreshCart } =
    useCart();
  const { isAuthenticated, user, isLoading: authLoading } = useAuth();
  const { formatPrice } = useCurrency();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const paymentStatusParam =
    searchParams.get("payment") ||
    (searchParams.get("canceled") === "true" ? "cancelled" : null);
  const retryOrderId = searchParams.get("orderId");
  const [retryingPayment, setRetryingPayment] = useState(false);
  const [sslChannels, setSslChannels] = useState<SslCommerzChannel[]>([]);
  const [sslModalOpen, setSslModalOpen] = useState(false);
  const [sslOrderMeta, setSslOrderMeta] = useState<{
    orderNumber?: string;
    total?: number;
    fallbackUrl?: string;
  } | null>(null);

  const [shipping, setShipping] = useState<AddressFormValues>(() =>
    createEmptyAddress(user?.name || "", user?.email || "")
  );
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>("cod");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayOption[]>([
    { id: "cod", label: "Cash On Delivery", kind: "cod" },
  ]);
  const [guestCheckout, setGuestCheckout] = useState(true);
  const [agreedPolicies, setAgreedPolicies] = useState(true);
  const [shippingOptions, setShippingOptions] = useState<CheckoutShippingOption[]>([]);
  const [selectedShippingOptionId, setSelectedShippingOptionId] = useState("");
  const [liveShippingCost, setLiveShippingCost] = useState<number | null>(null);
  const draftHydratedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHECKOUT_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          shipping?: Partial<AddressFormValues>;
          notes?: unknown;
          paymentChoice?: unknown;
          selectedShippingOptionId?: unknown;
        };
        if (parsed.shipping && typeof parsed.shipping === "object") {
          setShipping((prev) => ({
            fullName:
              typeof parsed.shipping?.fullName === "string"
                ? parsed.shipping.fullName
                : prev.fullName,
            phone:
              typeof parsed.shipping?.phone === "string"
                ? parsed.shipping.phone
                : prev.phone,
            email:
              typeof parsed.shipping?.email === "string"
                ? parsed.shipping.email
                : prev.email,
            street:
              typeof parsed.shipping?.street === "string"
                ? parsed.shipping.street
                : prev.street,
            district:
              typeof parsed.shipping?.district === "string" &&
              parsed.shipping.district
                ? parsed.shipping.district
                : prev.district,
            thana:
              typeof parsed.shipping?.thana === "string"
                ? parsed.shipping.thana
                : prev.thana,
          }));
        }
        if (typeof parsed.notes === "string") {
          setNotes(parsed.notes);
        }
        if (
          typeof parsed.paymentChoice === "string" &&
          ["cod", "sslcommerz", "card", "paypal", "paystack", "pesapal"].includes(
            parsed.paymentChoice
          )
        ) {
          setPaymentChoice(parsed.paymentChoice as PaymentChoice);
        }
        if (typeof parsed.selectedShippingOptionId === "string") {
          setSelectedShippingOptionId(parsed.selectedShippingOptionId);
        }
      }
    } catch {
      // Ignore storage read / JSON parse errors
    } finally {
      draftHydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      window.localStorage.setItem(
        CHECKOUT_DRAFT_STORAGE_KEY,
        JSON.stringify({
          shipping,
          notes,
          paymentChoice,
          selectedShippingOptionId,
        })
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [shipping, notes, paymentChoice, selectedShippingOptionId]);

  useEffect(() => {
    let active = true;
    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active) return;
        const p = json?.data?.payment || {};
        const nextGateways: PaymentGatewayOption[] = [];
        if (p.codEnabled !== false) {
          nextGateways.push({
            id: "cod",
            label: "Cash On Delivery",
            kind: "cod",
          });
        }
        if (p.sslcommerzConfigured) {
          nextGateways.push({
            id: "sslcommerz",
            label: "Online Payment",
            kind: "card",
          });
        }
        if (p.stripeConfigured) {
          nextGateways.push({
            id: "card",
            label: "Stripe (Card)",
            kind: "card",
          });
        }
        if (p.paypalConfigured) {
          nextGateways.push({
            id: "paypal",
            label: "PayPal",
            kind: "card",
          });
        }
        if (p.paystackConfigured) {
          nextGateways.push({
            id: "paystack",
            label: "Paystack",
            kind: "card",
          });
        }
        if (p.pesapalConfigured) {
          nextGateways.push({
            id: "pesapal",
            label: "Pesapal",
            kind: "card",
          });
        }
        setPaymentGateways(nextGateways);
        if (nextGateways.length > 0) {
          setPaymentChoice((prev) =>
            nextGateways.some((g) => g.id === prev) ? prev : nextGateways[0].id
          );
        }
        const allowGuest = json?.data?.checkout?.accounts?.guestCheckout;
        if (typeof allowGuest === "boolean") {
          setGuestCheckout(allowGuest);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user?.name && !user?.email) return;
    setShipping((prev) => {
      const nextName = !prev.fullName && user?.name ? user.name : prev.fullName;
      const nextEmail = !prev.email && user?.email ? user.email : prev.email;
      if (nextName === prev.fullName && nextEmail === prev.email) return prev;
      return { ...prev, fullName: nextName, email: nextEmail };
    });
  }, [user]);

  useEffect(() => {
    if (!items.length || subtotal <= 0) {
      setShippingOptions([]);
      setLiveShippingCost(0);
      return;
    }
    let active = true;
    fetch("/api/checkout/shipping-rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        country: "Bangladesh",
        state: shipping.district,
        selectedShippingOptionId: selectedShippingOptionId || undefined,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.success) return;
        const opts: CheckoutShippingOption[] = Array.isArray(json.data?.singleOptions)
          ? json.data.singleOptions
          : [];
        setShippingOptions(opts);
        if (opts.length > 0) {
          const matched =
            opts.find((o) => o.id === selectedShippingOptionId) ?? opts[0];
          if (matched.id !== selectedShippingOptionId) {
            setSelectedShippingOptionId(matched.id);
          }
          setLiveShippingCost(Number(matched.cost ?? 0));
        } else {
          setSelectedShippingOptionId("");
          setLiveShippingCost(Number(json.data?.shippingCost ?? 0));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [shipping.district, items.length, subtotal]);

  useEffect(() => {
    const onPageShow = () => {
      setSubmitting(false);
      setRetryingPayment(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleRetryPayment = async () => {
    if (!retryOrderId) return;
    setRetryingPayment(true);
    try {
      const res = await fetch("/api/payments/sslcommerz/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: retryOrderId, locale }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Could not restart payment session");
      }
      const channels: SslCommerzChannel[] = Array.isArray(json.data?.channels)
        ? json.data.channels
        : [];
      if (channels.length > 0) {
        setSslChannels(channels);
        setSslOrderMeta({ fallbackUrl: json.data?.url });
        setSslModalOpen(true);
        setRetryingPayment(false);
        return;
      }
      if (!json?.data?.url) {
        throw new Error("Could not restart payment session");
      }
      window.location.assign(json.data.url);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not restart payment session"
      );
      setRetryingPayment(false);
    }
  };

  const selectedShippingOption =
    shippingOptions.find((o) => o.id === selectedShippingOptionId) ??
    shippingOptions[0];
  const deliveryCost =
    subtotal <= 0
      ? 0
      : selectedShippingOption
        ? Number(selectedShippingOption.cost)
        : liveShippingCost !== null
          ? liveShippingCost
          : shipping.district === "Dhaka"
            ? 80
            : 130;
  const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryCost);

  const handleApplyCoupon = async () => {
    const code = couponCode.trim();
    if (!code) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Invalid coupon code");
      }
      const discount = Number(json?.data?.discount ?? json?.data?.discountAmount ?? 0);
      setCouponDiscount(discount);
      setAppliedCoupon(code.toUpperCase());
      toast.success(`Coupon ${code.toUpperCase()} applied`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated && !guestCheckout) {
      toast.error("Please login or register to complete checkout");
      router.push("/login?redirect=/checkout");
      return;
    }
    if (!items.length) {
      toast.error("Your cart is empty");
      return;
    }
    if (!agreedPolicies) {
      toast.error(
        "Please agree to the Terms and Conditions, Privacy Policy and Refund Policy",
      );
      return;
    }
    if (
      !shipping.fullName.trim() ||
      !shipping.phone.trim() ||
      !shipping.street.trim() ||
      !shipping.district.trim()
    ) {
      toast.error("Please fill in your name, phone number, address, and district");
      return;
    }

    if (shipping.street.trim().length < 5) {
      toast.error("Please enter a complete street / house address (at least 5 characters)");
      return;
    }

    if (!isValidBdPhone(shipping.phone)) {
      toast.error(
        "Please enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX)"
      );
      return;
    }

    setSubmitting(true);
    try {
      const shippingAddress = toAddressPayload(shipping);
      const checkoutMethod = paymentChoice;

      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress,
          billingAddress: shippingAddress,
          paymentMethod: checkoutMethod,
          email: shipping.email.trim() || undefined,
          phone: shippingAddress.phone,
          customerNote: notes.trim() || undefined,
          couponCode: appliedCoupon || undefined,
          selectedShippingOptionId: selectedShippingOption?.id || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Could not place order");
      }

      if (checkoutMethod !== "cod") {
        const channels: SslCommerzChannel[] = Array.isArray(json?.data?.channels)
          ? json.data.channels
          : [];
        if (checkoutMethod === "sslcommerz" && channels.length > 0) {
          setSslChannels(channels);
          setSslOrderMeta({
            orderNumber: json?.data?.orderNumber,
            total: grandTotal,
            fallbackUrl: json?.data?.url,
          });
          setSslModalOpen(true);
          setSubmitting(false);
          return;
        }
        const redirectTarget = json?.data?.url || json?.data?.redirectUrl;
        if (!redirectTarget) {
          throw new Error("Could not get payment gateway redirect URL");
        }
        toast.success("Redirecting to payment gateway...");
        setTimeout(() => setSubmitting(false), 12000);
        window.location.assign(redirectTarget);
        return;
      }

      const orderId =
        json?.data?.order?._id || json?.data?.orderId || json?.data?._id;
      const orderNumber =
        json?.data?.order?.orderNumber || json?.data?.orderNumber || "";
      try {
        window.localStorage.removeItem(CHECKOUT_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      await refreshCart(true);
      toast.success("Order placed successfully!");
      const successParams = new URLSearchParams();
      if (orderNumber) successParams.set("order", String(orderNumber));
      if (orderId) successParams.set("orderId", String(orderId));
      const qs = successParams.toString();
      router.push(qs ? `/checkout/success?${qs}` : "/checkout/success");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Order submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-[var(--pm-bg)] pb-14 text-[var(--pm-text)]">
      <div className="mx-auto max-w-[1320px] px-4 pt-6">
        {/* Title & Breadcrumb */}
        <div className="mb-6 text-center">
          <h1 className="text-[26px] font-bold text-[var(--pm-text)]">Checkout</h1>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-[13px] text-[var(--pm-text-muted)]">
            <Link href="/" className="hover:text-[var(--pm-primary)]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[var(--pm-primary)]">Checkout</span>
          </div>
        </div>

        {/* Payment Failed / Cancelled Banner */}
        {paymentStatusParam === "failed" || paymentStatusParam === "cancelled" ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950">
            <div>
              <p className="text-[14px] font-semibold">
                {paymentStatusParam === "cancelled"
                  ? "Payment was cancelled before completion."
                  : "Online payment failed or could not be verified."}
              </p>
              <p className="mt-0.5 text-[12px] text-amber-800">
                {retryOrderId
                  ? "Your order is saved as pending. You can generate a fresh payment link and try again."
                  : "Please try placing your order again or choose Cash On Delivery."}
              </p>
            </div>
            {retryOrderId ? (
              <button
                type="button"
                onClick={handleRetryPayment}
                disabled={retryingPayment}
                className="rounded-[6px] bg-[var(--pm-primary)] px-4 py-2 text-[13px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90 disabled:opacity-60"
              >
                {retryingPayment ? "Opening Gateway..." : "Retry Online Payment"}
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Login / Register prompt bar (when guest checkout is enabled) */}
        {!isAuthenticated && guestCheckout ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[var(--pm-primary)]/20 bg-[var(--pm-surface)] px-3.5 py-2.5 shadow-xs sm:mb-6 sm:gap-4 sm:px-5 sm:py-4">
            <div className="flex items-center gap-2.5 sm:items-start sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--pm-primary)]/10 text-[var(--pm-primary)] sm:h-9 sm:w-9">
                <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-snug text-[var(--pm-text)] sm:text-[14px]">
                  <span className="sm:hidden">
                    Checking out as guest. Login to keep your info safe.
                  </span>
                  <span className="hidden sm:inline">
                    You are checking out as a guest. To keep your information, please login.
                  </span>
                </p>
                <p className="mt-0.5 hidden text-[12px] text-[var(--pm-text-muted)] sm:block">
                  Keep your delivery details safe &amp; secure, and track all your orders in one place.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/login?redirect=/checkout"
                className="rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3 py-1 text-[12px] font-medium text-[var(--pm-text)] hover:border-[var(--pm-primary)] hover:text-[var(--pm-primary)] sm:px-4 sm:py-1.5 sm:text-[13px]"
              >
                Login
              </Link>
              <Link
                href="/register?redirect=/checkout"
                className="rounded-[6px] bg-[var(--pm-primary)] px-3 py-1 text-[12px] font-medium text-[var(--pm-on-primary)] hover:opacity-90 sm:px-4 sm:py-1.5 sm:text-[13px]"
              >
                Sign Up
              </Link>
            </div>
          </div>
        ) : null}

        {isLoading || authLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--pm-primary)]" />
          </div>
        ) : !isAuthenticated && !guestCheckout ? (
          <div className="mx-auto max-w-[520px] rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-6 py-12 text-center">
            <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-[var(--pm-primary)]" />
            <h2 className="text-[18px] font-bold text-[var(--pm-text)]">
              Sign in required to checkout
            </h2>
            <p className="mt-2 text-[14px] text-[var(--pm-text-muted)]">
              Guest checkout is currently turned off. Please login or create an account to place your order.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                href="/login?redirect=/checkout"
                className="rounded-[6px] bg-[var(--pm-primary)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90"
              >
                Login
              </Link>
              <Link
                href="/register?redirect=/checkout"
                className="rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-text)] hover:border-[var(--pm-primary)] hover:text-[var(--pm-primary)]"
              >
                Register
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          paymentStatusParam === "failed" || paymentStatusParam === "cancelled" ? (
            <div className="mx-auto max-w-[560px] rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-6 py-12 text-center">
              <CreditCard className="mx-auto mb-3 h-12 w-12 text-amber-600" />
              <h2 className="text-[18px] font-bold text-[var(--pm-text)]">
                {paymentStatusParam === "cancelled"
                  ? "Payment Cancelled"
                  : "Payment Failed"}
              </h2>
              <p className="mt-2 text-[14px] text-[var(--pm-text-muted)]">
                {retryOrderId
                  ? "Your order has been created and is waiting for payment. Click below to open a fresh SSLCommerz payment link."
                  : "Your payment was not completed. Please return to the shop and try again."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {retryOrderId ? (
                  <button
                    type="button"
                    onClick={handleRetryPayment}
                    disabled={retryingPayment}
                    className="rounded-[6px] bg-[var(--pm-primary)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90 disabled:opacity-60"
                  >
                    {retryingPayment ? "Opening Gateway..." : "Retry Online Payment"}
                  </button>
                ) : null}
                <Link
                  href="/products"
                  className="rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-text)] hover:border-[var(--pm-primary)] hover:text-[var(--pm-primary)]"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] py-16 text-center">
              <ShoppingBag className="mb-3 h-14 w-14 text-[var(--pm-text-muted)]" />
              <p className="text-[16px] font-semibold text-[var(--pm-text)]">
                Your cart is empty
              </p>
              <Link
                href="/products"
                className="mt-4 rounded-[6px] bg-[var(--pm-primary)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90"
              >
                Continue Shopping
              </Link>
            </div>
          )
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Order Review, Shipping Address, Billing Address */}
            <div className="space-y-6 lg:col-span-7">
              {/* Order review */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-[var(--pm-text)]">
                  <span className="h-4 w-0.5 rounded bg-[var(--pm-primary)]" />
                  <span>Order review</span>
                </h2>

                <div className="divide-y divide-[var(--pm-border)]">
                  {items.map((item) => {
                    const pid = item.productId.toString();
                    const vid = item.variantId?.toString();
                    return (
                      <div
                        key={vid ? `${pid}-${vid}` : pid}
                        className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={
                              item.image ||
                              "/pure-mart-bd/products/sundarban-honey-1kg.svg"
                            }
                            alt={item.name}
                            className="h-14 w-14 shrink-0 rounded-[6px] border border-[var(--pm-border)] object-contain p-1"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-[var(--pm-text)]">
                              {item.name}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-3">
                              <span className="text-[13px] text-[var(--pm-text-muted)]">
                                Qty:
                              </span>
                              <div className="inline-flex h-7 items-center rounded-[4px] border border-[var(--pm-border)]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateItem(pid, Math.max(1, item.quantity - 1), vid)
                                  }
                                  disabled={item.quantity <= 1}
                                  className="px-2 text-[var(--pm-text)] hover:bg-[var(--pm-bg)] disabled:opacity-40"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="px-2.5 text-[13px] font-semibold">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void updateItem(pid, item.quantity + 1, vid)}
                                  className="px-2 text-[var(--pm-text)] hover:bg-[var(--pm-bg)]"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="text-[14px] font-bold text-[var(--pm-text)]">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void removeItem(pid, vid)}
                          aria-label="Delete item"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[var(--pm-sale)] text-white hover:opacity-90"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Shipping Address */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-[var(--pm-text)]">
                  <span className="h-4 w-0.5 rounded bg-[var(--pm-primary)]" />
                  <span>Shipping Address</span>
                </h2>

                <AddressFields
                  value={shipping}
                  onChange={setShipping}
                  ariaLabelPrefix="Shipping"
                />
              </div>

              {/* Payment method */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                <h2 className="mb-4 flex items-center gap-2 text-[16px] font-bold text-[var(--pm-text)]">
                  <span className="h-4 w-0.5 rounded bg-[var(--pm-primary)]" />
                  <span>Payment method</span>
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {paymentGateways.length === 0 ? (
                    <p className="col-span-full text-[13px] text-[var(--pm-text-muted)]">
                      No payment methods are currently enabled in Admin Settings.
                    </p>
                  ) : (
                    paymentGateways.map((opt) => {
                      const active = paymentChoice === opt.id;
                      const Icon = opt.kind === "cod" ? Banknote : CreditCard;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentChoice(opt.id)}
                          className={`flex items-center justify-between rounded-[6px] border px-3.5 py-2.5 text-[14px] font-medium transition-colors ${
                            active
                              ? "border-[var(--pm-primary)] bg-[var(--pm-secondary)]/15 text-[var(--pm-text)]"
                              : "border-[var(--pm-border)] bg-[var(--pm-surface)] text-[var(--pm-text)] hover:border-[var(--pm-primary)]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                            <span>{opt.label}</span>
                          </span>
                          {active ? (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--pm-primary)] text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Coupon, Delivery Method, Totals, Special Notes */}
            <div className="space-y-6 lg:col-span-5">

              {/* Coupon */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                <h3 className="mb-3 text-[15px] font-bold text-[var(--pm-text)]">
                  Have any coupon or gift voucher?
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter Coupon"
                    className="h-[42px] min-w-0 flex-1 rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3.5 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading}
                    className="h-[42px] shrink-0 whitespace-nowrap rounded-[6px] bg-[var(--pm-primary)] px-3.5 text-[13px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90 disabled:opacity-60 sm:px-4"
                  >
                    {couponLoading ? "..." : "Apply coupon"}
                  </button>
                </div>
              </div>

              {/* Delivery Method (from Admin Shipping Zones) */}
              {shippingOptions.length > 0 ? (
                <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                  <h3 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[var(--pm-text)]">
                    <span className="h-4 w-0.5 rounded bg-[var(--pm-primary)]" />
                    <span>Delivery method ({shipping.district})</span>
                  </h3>
                  <div className="space-y-2">
                    {shippingOptions.map((opt) => {
                      const active = opt.id === (selectedShippingOption?.id ?? "");
                      const days =
                        opt.deliveryDays &&
                        (opt.deliveryDays.min > 0 || opt.deliveryDays.max > 0)
                          ? opt.deliveryDays.min === opt.deliveryDays.max
                            ? `${opt.deliveryDays.min} day${opt.deliveryDays.min > 1 ? "s" : ""}`
                            : `${opt.deliveryDays.min}–${opt.deliveryDays.max} days`
                          : null;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedShippingOptionId(opt.id);
                            setLiveShippingCost(Number(opt.cost ?? 0));
                          }}
                          className={`flex w-full items-center justify-between rounded-[6px] border px-3.5 py-2.5 text-left transition-colors ${
                            active
                              ? "border-[var(--pm-primary)] bg-[var(--pm-primary)]/5"
                              : "border-[var(--pm-border)] bg-[var(--pm-surface)] hover:border-[var(--pm-primary)]/50"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                active
                                  ? "border-[var(--pm-primary)] bg-[var(--pm-primary)]"
                                  : "border-[var(--pm-border)]"
                              }`}
                            >
                              {active ? (
                                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              ) : null}
                            </span>
                            <div>
                              <p className="text-[14px] font-medium text-[var(--pm-text)]">
                                {opt.name}
                              </p>
                              {days ? (
                                <p className="text-[12px] text-[var(--pm-text-muted)]">
                                  Estimated: {days}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span className="text-[14px] font-semibold text-[var(--pm-text)]">
                            {formatPrice(opt.cost)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Totals Summary */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5 space-y-2.5 text-[14px]">
                <div className="flex items-center justify-between text-[var(--pm-text-muted)]">
                  <span>Sub total</span>
                  <span className="font-semibold text-[var(--pm-text)]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                {couponDiscount > 0 ? (
                  <div className="flex items-center justify-between text-emerald-700">
                    <span>Discount ({appliedCoupon})</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between text-[var(--pm-text-muted)]">
                  <span>Delivery cost ({shipping.district})</span>
                  <span className="font-semibold text-[var(--pm-text)]">
                    {formatPrice(deliveryCost)}
                  </span>
                </div>
                <hr className="border-[var(--pm-border)]" />
                <div className="flex items-center justify-between text-[16px] font-bold text-[var(--pm-text)]">
                  <span>Total</span>
                  <span>{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {/* Special notes */}
              <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5">
                <h3 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[var(--pm-text)]">
                  <span className="h-4 w-0.5 rounded bg-[var(--pm-primary)]" />
                  <span>Special notes (Optional)</span>
                </h3>
                <textarea
                  rows={3}
                  maxLength={90}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any delivery instruction..."
                  className="w-full rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
                />
                <p className="mt-1 text-right text-[12px] text-[var(--pm-text-muted)]">
                  {notes.length} / 90 characters
                </p>
              </div>

              {/* Policy agreement with circular default-checked checkbox */}
              <div className="flex items-start gap-2.5 px-1">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={agreedPolicies}
                  aria-label="Agree to Terms and Conditions, Privacy Policy and Refund Policy"
                  onClick={() => setAgreedPolicies((prev) => !prev)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    agreedPolicies
                      ? "border-[var(--pm-primary)] bg-[var(--pm-primary)] text-white"
                      : "border-[var(--pm-border)] bg-[var(--pm-surface)] text-transparent hover:border-[var(--pm-primary)]"
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </button>
                <span className="text-[13px] leading-relaxed text-[var(--pm-text-muted)]">
                  I have read and agree to{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-medium text-[var(--pm-primary)] underline-offset-2 hover:underline"
                  >
                    Terms and Conditions
                  </Link>
                  ,{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-medium text-[var(--pm-primary)] underline-offset-2 hover:underline"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/returns"
                    target="_blank"
                    className="font-medium text-[var(--pm-primary)] underline-offset-2 hover:underline"
                  >
                    Refund Policy
                  </Link>
                  .
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting || !agreedPolicies}
                className="flex h-[48px] w-full items-center justify-center rounded-[6px] bg-[var(--pm-primary)] text-[15px] font-bold uppercase tracking-wider text-[var(--pm-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? "Placing Order..." : "Confirm Order"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* SSLCommerz Direct Channel Selection Modal (Mobile Banking / Cards / Net Banking) */}
      {sslModalOpen && sslChannels.length > 0 ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select SSLCommerz Payment Method"
        >
          <div className="max-h-[85vh] w-full max-w-[560px] overflow-y-auto rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--pm-border)] pb-3">
              <div>
                <h3 className="text-[17px] font-bold text-[var(--pm-text)]">
                  Choose Payment Channel (SSLCommerz)
                </h3>
                <p className="mt-0.5 text-[12px] text-[var(--pm-text-muted)]">
                  {sslOrderMeta?.orderNumber
                    ? `Order ${sslOrderMeta.orderNumber} · `
                    : ""}
                  Select bKash, Nagad, Card, or Bank to pay securely.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSslModalOpen(false)}
                className="rounded-[6px] border border-[var(--pm-border)] px-2.5 py-1 text-[12px] font-medium text-[var(--pm-text-muted)] hover:text-[var(--pm-text)]"
              >
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {sslChannels.map((ch) => (
                <button
                  key={`${ch.gw}-${ch.name}`}
                  type="button"
                  onClick={() => {
                    toast.success(`Opening ${ch.name}...`);
                    window.location.assign(ch.redirectGatewayURL);
                  }}
                  className="flex flex-col items-center justify-center gap-2 rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3 text-center transition-colors hover:border-[var(--pm-primary)] hover:bg-[var(--pm-primary)]/5"
                >
                  {ch.logo ? (
                    <img
                      src={ch.logo}
                      alt={ch.name}
                      className="h-9 w-auto max-w-[84px] object-contain"
                    />
                  ) : (
                    <CreditCard className="h-7 w-7 text-[var(--pm-primary)]" />
                  )}
                  <span className="line-clamp-1 text-[12px] font-semibold text-[var(--pm-text)]">
                    {ch.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
