"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/language/link";
import { useTranslations } from "next-intl";
import { X, ShoppingBag, Loader2, ArrowRight, Minus, Plus, ChevronLeft, ChevronRight, Tag } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AppImage } from "@/components/ui/app-image";
import { useCurrency } from "@/providers/currency-provider";
import { useCart } from "@/hooks/use-cart";
import { FreeShippingProgress } from "@/components/cart/free-shipping-progress";
import { groupCartItemsBySeller } from "@/lib/cart/cart-sellers";
import { formatVariantOptionLines } from "@/lib/cart/variant-options";
import type { CartItem } from "@/types";
import { toast } from "@/components/ui/toast-notification";
import { refusalMessage } from "@/lib/api/client";
import { analyticsItemsFromCart, trackCartView } from "@/lib/analytics/events";
import { formatPreorderReleaseDate } from "@/lib/products/preorder-date";

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatPreorderDate(value?: unknown) {
  return formatPreorderReleaseDate(value);
}

function getPreorderPaymentLabel(item: {
  preorderDepositAmount?: number;
  preorderOutstandingAmount?: number;
}) {
  const dueNow = Number(item.preorderDepositAmount || 0);
  const dueLater = Number(item.preorderOutstandingAmount || 0);
  if (dueLater <= 0) return "";
  return { dueNow, dueLater };
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const t = useTranslations();
  const { currency, formatPrice } = useCurrency();
  const {
    items,
    subtotal,
    isLoading,
    updateItem,
    removeItem,
    addItem,
  } = useCart();

  const [upsellProducts, setUpsellProducts] = useState<
    Array<{ _id: string; name: string; price: number; image: string; vendorId?: string }>
  >([]);
  const upsellRef = useRef<HTMLDivElement>(null);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async () => {
    const code = couponCode.trim();
    if (!code) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          subtotal,
          cartItems: items.map((i) => ({
            productId: i.productId.toString(),
            price: i.price,
            quantity: i.quantity,
            vendorId: i.vendorId?.toString(),
          })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Invalid coupon code");
      }
      const discount = Number(json?.data?.discount ?? 0);
      setCouponDiscount(discount);
      setAppliedCoupon(json?.data?.code || code.toUpperCase());
      toast.success(`Coupon ${(json?.data?.code || code).toUpperCase()} applied`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  useEffect(() => {
    if (!open || upsellProducts.length > 0) return;
    let active = true;
    fetch("/api/products?limit=8&featured=true")
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const list = Array.isArray(json?.data?.data)
          ? json.data.data
          : Array.isArray(json?.data?.products)
            ? json.data.products
            : Array.isArray(json?.data)
              ? json.data
              : [];
        setUpsellProducts(
          list.slice(0, 6).map((p: { _id: string; name?: string; title?: string; price?: number; images?: string[]; vendorId?: string | { _id?: string } }) => ({
            _id: String(p._id),
            name: p.name || p.title || "Product",
            price: Number(p.price ?? 0),
            image: p.images?.[0] || "/pure-mart-bd/products/sundarban-honey-1kg.svg",
            vendorId: typeof p.vendorId === "object" && p.vendorId?._id ? String(p.vendorId._id) : p.vendorId ? String(p.vendorId) : "",
          })),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open, upsellProducts.length]);

  // Grouped only when the bag actually holds more than one seller — on a
  // single-seller cart the header is noise on every line.
  const sellerGroups = useMemo(
    () =>
      groupCartItemsBySeller(
        items,
        t.has("cart.unknownSeller") ? t("cart.unknownSeller") : "Another seller",
      ),
    [items, t],
  );
  const [removingItems, setRemovingItems] = useState<Set<string>>(new Set());
  const cartViewSignature = useMemo(
    () =>
      items
        .map(
          (item) =>
            `${String(item.productId)}:${String(item.variantId || "")}:${
              item.quantity
            }`,
        )
        .join("|"),
    [items],
  );

  useEffect(() => {
    if (!open || !items.length || !cartViewSignature) return;

    trackCartView({
      currency: currency.code,
      value: subtotal,
      items: analyticsItemsFromCart(items),
    });
  }, [cartViewSignature, currency.code, items, open, subtotal]);

  const getItemKey = (productId: string, variantId?: string) =>
    variantId ? `${productId}-${variantId}` : productId;

  const handleQuantityChange = async (
    productId: string,
    quantity: number,
    variantId?: string
  ) => {
    try {
      await updateItem(productId, quantity, variantId);
    } catch (error) {
      toast.error(refusalMessage(error) ?? t("common.error"));
    }
  };

  const handleRemoveItem = async (productId: string, variantId?: string) => {
    const key = getItemKey(productId, variantId);
    setRemovingItems((prev) => new Set(prev).add(key));
    try {
      await removeItem(productId, variantId);
      toast.success(t("cart.itemRemoved"));
    } catch (error) {
      toast.error(refusalMessage(error) ?? t("common.error"));
    } finally {
      setRemovingItems((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  };

  /**
   * One drawer line. Extracted so the list can render flat or under
   * per-seller headers without duplicating the markup.
   */
  // Said before they pay: a final-sale line cannot be sent back.
  const finalSaleLabel = t("cart.finalSale");

  const renderLine = (item: CartItem) => {
        const key = getItemKey(
          item.productId.toString(),
          item.variantId?.toString()
        );
        const isRemoving = removingItems.has(key);
        const preorderPayment = getPreorderPaymentLabel(item);
        const variantLines = formatVariantOptionLines(item);

        return (
          <div key={key} className="px-5 py-4">
            <div className="flex items-center gap-3.5">
              {/* Product Image */}
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)]">
                {item.image ? (
                  <AppImage
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-contain p-1"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                )}
              </div>

              {/* Product Details & Inline Stepper + Line Math */}
              <div className="flex-1 min-w-0">
                <h3 className="truncate text-[14px] font-medium text-[var(--pm-text)]">
                  {item.name}
                </h3>

                {variantLines.length > 0 && (
                  <p className="text-xs text-[var(--pm-text-muted)]">
                    {variantLines.join(" · ")}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="inline-flex h-8 items-center rounded-[4px] border border-[var(--pm-border)] bg-[var(--pm-surface)]">
                    <button
                      type="button"
                      onClick={() =>
                        void handleQuantityChange(
                          item.productId.toString(),
                          item.quantity - 1,
                          item.variantId?.toString(),
                        )
                      }
                      disabled={isRemoving || item.quantity <= 1}
                      aria-label="Decrease quantity"
                      className="inline-flex h-full w-7 items-center justify-center text-[var(--pm-text)] hover:bg-[var(--pm-bg)] disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-6 text-center text-xs font-semibold tabular-nums text-[var(--pm-text)]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleQuantityChange(
                          item.productId.toString(),
                          item.quantity + 1,
                          item.variantId?.toString(),
                        )
                      }
                      disabled={isRemoving}
                      aria-label="Increase quantity"
                      className="inline-flex h-full w-7 items-center justify-center text-[var(--pm-text)] hover:bg-[var(--pm-bg)] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <span className="text-[13px] font-medium text-[var(--pm-text-muted)]">
                    × {formatPrice(item.price)} ={" "}
                    <strong className="text-[var(--pm-text)]">
                      {formatPrice(item.price * item.quantity)}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Remove × button */}
              <button
                type="button"
                onClick={() =>
                  handleRemoveItem(
                    item.productId.toString(),
                    item.variantId?.toString(),
                  )
                }
                disabled={isRemoving}
                aria-label="Remove item"
                className="shrink-0 p-1 text-[var(--pm-text-muted)] transition-colors hover:text-[var(--pm-sale)] disabled:opacity-50"
              >
                {isRemoving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <X className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex w-[min(94vw,420px)] flex-col gap-0 bg-[var(--pm-surface)] p-0 sm:max-w-[420px]"
      >
        {/* Header: SHOPPING CART + Close → */}
        <SheetHeader className="border-b border-[var(--pm-border)] px-5 py-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-[15px] font-bold uppercase tracking-wide text-[var(--pm-text)]">
              SHOPPING CART
            </SheetTitle>
            <SheetClose className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--pm-text-muted)] transition-colors hover:text-[var(--pm-primary)]">
              <span>Close</span>
              <ArrowRight className="h-4 w-4" />
            </SheetClose>
          </div>
        </SheetHeader>

        {/* Cart Items */}
        <div className="flex flex-1 flex-col overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <img
                src="/pure-mart-bd/empty-cart.png"
                alt="Empty shopping cart"
                className="mb-5 h-32 w-auto max-w-[190px] object-contain sm:h-36"
              />
              <p className="text-[16px] font-semibold text-[var(--pm-text)]">
                Your cart is empty!
              </p>
              <p className="mt-1.5 max-w-[240px] text-[13px] leading-relaxed text-[var(--pm-text-muted)]">
                Looks like you haven&apos;t added anything to your cart yet.
              </p>
              <Button
                asChild
                onClick={() => onOpenChange(false)}
                className="mt-5 rounded-[8px] bg-[var(--pm-primary)] px-6 py-2.5 text-[14px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90"
              >
                <Link href="/products">Start Shopping</Link>
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--pm-border)]">
              {items.map(renderLine)}
            </div>
          )}
        </div>

        {/* You May Also Like + Coupon + Overview + Single CHECKOUT button */}
        {items.length > 0 && (
          <div className="border-t border-[var(--pm-border)] bg-[var(--pm-surface)] px-5 py-4 space-y-3.5">
            {upsellProducts.length > 0 ? (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[var(--pm-text)]">
                    You May Also Like
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous suggestions"
                      onClick={() => upsellRef.current?.scrollBy({ left: -220, behavior: "smooth" })}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pm-bg)] text-[var(--pm-text-muted)] hover:text-[var(--pm-primary)]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next suggestions"
                      onClick={() => upsellRef.current?.scrollBy({ left: 220, behavior: "smooth" })}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[var(--pm-on-primary)] hover:opacity-90"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div ref={upsellRef} className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                  {upsellProducts.map((up) => (
                    <div
                      key={up._id}
                      className="flex w-[215px] shrink-0 items-center gap-2.5 rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-2"
                    >
                      <img
                        src={up.image}
                        alt={up.name}
                        className="h-12 w-12 shrink-0 rounded object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-[var(--pm-text)]">
                          {up.name}
                        </p>
                        <p className="text-[12px] font-semibold text-[var(--pm-primary)]">
                          {formatPrice(up.price)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void addItem({
                              productId: up._id,
                              name: up.name,
                              price: up.price,
                              quantity: 1,
                              image: up.image,
                              vendorId: up.vendorId || "",
                            })
                          }
                          className="mt-1 rounded-full bg-[var(--pm-primary)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--pm-on-primary)] hover:opacity-90"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Coupon Code */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--pm-text-muted)]" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  className="h-[36px] w-full rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] pl-8 pr-2.5 text-[13px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponLoading}
                className="h-[36px] shrink-0 rounded-[6px] border border-[var(--pm-primary)] px-3 text-[12px] font-semibold text-[var(--pm-primary)] transition-colors hover:bg-[var(--pm-primary)] hover:text-[var(--pm-on-primary)] disabled:opacity-60"
              >
                {couponLoading ? "..." : "Apply"}
              </button>
            </div>

            {/* Order Overview */}
            <div className="space-y-1 border-t border-[var(--pm-border)] pt-2.5 text-[13px]">
              <div className="flex items-center justify-between text-[var(--pm-text-muted)]">
                <span>Subtotal</span>
                <span className="font-medium text-[var(--pm-text)]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {couponDiscount > 0 ? (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Discount ({appliedCoupon})</span>
                  <span>-{formatPrice(couponDiscount)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between pt-0.5 text-[15px] font-bold text-[var(--pm-text)]">
                <span>Total:</span>
                <span>{formatPrice(Math.max(0, subtotal - couponDiscount))}</span>
              </div>
            </div>

            <Link
              href={
                appliedCoupon
                  ? `/checkout?coupon=${encodeURIComponent(appliedCoupon)}`
                  : "/checkout"
              }
              onClick={() => onOpenChange(false)}
              className="flex h-[44px] w-full items-center justify-center rounded-[6px] bg-[var(--pm-primary)] text-[14px] font-bold uppercase tracking-wider text-[var(--pm-on-primary)] transition-opacity hover:opacity-90"
            >
              CHECKOUT
            </Link>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
