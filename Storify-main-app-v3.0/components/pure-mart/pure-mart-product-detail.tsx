"use client";

import { useState } from "react";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import {
  ChevronRight,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
} from "lucide-react";
import { useCartActions } from "@/hooks/use-cart";
import { useCurrency } from "@/providers/currency-provider";
import { toast } from "@/components/ui/toast-notification";
import { ReviewsListLazy } from "@/components/reviews/reviews-list-lazy";
import {
  StandardProductCard,
  type PureMartProductItem,
} from "./pure-mart-product-card";

export interface PureMartDetailProduct {
  _id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  stock: number;
  sku?: string;
  shortDescription?: string;
  description?: string;
  images: string[];
  vendorId?: string;
  category?: { name: string; slug: string };
  brand?: { name: string; slug: string; logo?: string };
}

function formatBDT(amount: number) {
  return `৳${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PureMartProductDetail({
  product,
  relatedProducts,
  locale,
  storePhone = "+8801604635555",
  whatsappPhone = "8801350153669",
}: {
  product: PureMartDetailProduct;
  relatedProducts: PureMartProductItem[];
  locale: string;
  storePhone?: string;
  whatsappPhone?: string;
}) {
  const router = useRouter();
  const { addItem } = useCartActions();
  const { formatPrice } = useCurrency();
  const images =
    product.images.length > 0
      ? product.images
      : ["/pure-mart-bd/products/sundarban-honey-1kg.svg"];
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [activeTab, setActiveTab] = useState<"description" | "policy">(
    "description",
  );

  const saveAmount =
    product.comparePrice && product.comparePrice > product.price
      ? product.comparePrice - product.price
      : 0;

  const isOutOfStock = product.stock <= 0;

  const handleAdd = async (goCheckout = false) => {
    if (isOutOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    setAdding(true);
    try {
      await addItem({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity,
        image: images[0],
        vendorId: product.vendorId || "",
      });
      if (goCheckout) {
        router.push("/checkout");
      } else {
        toast.success(`${product.name} (×${quantity}) added to cart`);
      }
    } catch {
      toast.error("Could not add item to cart");
    } finally {
      setAdding(false);
    }
  };

  const cleanPhone = storePhone.replace(/[^\d+]/g, "");
  const waNumber = whatsappPhone.replace(/[^\d]/g, "");
  const waMessage = encodeURIComponent(
    `Assalamu Alaikum Pure Mart BD! I want to order:\n• Product: ${product.name}\n• Quantity: ${quantity}\n• Price: ${formatPrice(product.price * quantity)}`,
  );

  return (
    <div className="w-full bg-[var(--pm-bg)] pb-12 text-[var(--pm-text)]">
      <div className="mx-auto max-w-[1320px] px-4 pt-5">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-[13px] text-[var(--pm-text-muted)]"
        >
          <Link href="/" className="hover:text-[var(--pm-primary)]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/products" className="hover:text-[var(--pm-primary)]">
            Products
          </Link>
          {product.category ? (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link
                href={`/products?category=${product.category.slug}`}
                className="hover:text-[var(--pm-primary)]"
              >
                {product.category.name}
              </Link>
            </>
          ) : null}
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate font-medium text-[var(--pm-text)]">
            {product.name}
          </span>
        </nav>

        {/* Main 2-Column Product Card */}
        <div className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Gallery (6 cols) */}
            <div className="lg:col-span-6">
              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                {/* Thumbnails (vertical on sm+, horizontal below on mobile) */}
                <div className="flex gap-2.5 overflow-x-auto sm:w-[74px] sm:flex-col sm:overflow-visible">
                  {images.map((img, idx) => (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[6px] border bg-[var(--pm-surface)] p-1 transition-all ${
                        activeImage === idx
                          ? "border-[var(--pm-primary)] ring-1 ring-[var(--pm-primary)]"
                          : "border-[var(--pm-border)] hover:border-[var(--pm-secondary)]"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  ))}
                </div>

                {/* Main Image */}
                <div className="group relative flex-1 overflow-hidden rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)]">
                  <div className="aspect-square w-full p-4">
                    <img
                      src={images[activeImage]}
                      alt={product.name}
                      className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Buy Box (6 cols) */}
            <div className="flex flex-col justify-start lg:col-span-6">
              <h1 className="text-[22px] font-semibold leading-[1.3] text-[var(--pm-text)] sm:text-[26px]">
                {product.name}
              </h1>

              {/* Price & Discount */}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="text-[24px] font-bold text-[var(--pm-primary)]">
                  {formatPrice(product.price)}
                </span>
                {product.comparePrice && product.comparePrice > product.price ? (
                  <del className="text-[16px] font-normal text-[var(--pm-text-muted)]">
                    {formatPrice(product.comparePrice)}
                  </del>
                ) : null}
                {saveAmount > 0 ? (
                  <span className="rounded-full bg-[var(--pm-accent)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--pm-text)]">
                    Save {formatPrice(saveAmount)}
                  </span>
                ) : null}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    isOutOfStock
                      ? "bg-red-100 text-red-700"
                      : "bg-[var(--pm-secondary)]/25 text-[var(--pm-primary)]"
                  }`}
                >
                  {isOutOfStock ? "Out of Stock" : "In Stock"}
                </span>
              </div>

              {product.shortDescription ? (
                <p className="mt-3 text-[14px] leading-relaxed text-[var(--pm-text-muted)]">
                  {product.shortDescription}
                </p>
              ) : null}

              <hr className="my-5 border-[var(--pm-border)]" />

              {/* Quantity Selector */}
              <div className="flex items-center gap-4">
                <span className="text-[14px] font-medium text-[var(--pm-text)]">
                  Quantity:
                </span>
                <div className="inline-flex h-[40px] items-center rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-full w-10 items-center justify-center text-[var(--pm-text)] transition-colors hover:bg-[var(--pm-bg)]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-[15px] font-semibold text-[var(--pm-text)]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setQuantity((q) =>
                        product.stock > 0 ? Math.min(product.stock, q + 1) : q + 1,
                      )
                    }
                    className="flex h-full w-10 items-center justify-center text-[var(--pm-text)] transition-colors hover:bg-[var(--pm-bg)]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 2x2 Action Buttons (Add To Cart, Buy Now, Order On WhatsApp, Call For Order) */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleAdd(false)}
                  disabled={adding || isOutOfStock}
                  className="group/btn relative flex h-[44px] items-center justify-center gap-2 overflow-hidden rounded-[6px] bg-[var(--pm-primary)] px-4 text-[14px] font-semibold uppercase tracking-wide text-[var(--pm-on-primary)] disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E5445] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
                  />
                  <ShoppingBag className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{isOutOfStock ? "OUT OF STOCK" : adding ? "ADDING..." : "ADD TO CART"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  disabled={adding || isOutOfStock}
                  className="group/btn relative flex h-[44px] items-center justify-center overflow-hidden rounded-[6px] bg-[var(--pm-text)] px-4 text-[14px] font-semibold uppercase tracking-wide text-[var(--pm-surface)] disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[var(--pm-primary)] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
                  />
                  <span className="relative z-10">BUY NOW</span>
                </button>

                <a
                  href={`https://wa.me/${waNumber}?text=${waMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group/btn relative flex h-[44px] items-center justify-center gap-2 overflow-hidden rounded-[6px] bg-[#25A75B] px-4 text-[14px] font-semibold text-white"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E8E4C] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
                  />
                  <MessageCircle className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">Order On WhatsApp</span>
                </a>

                <a
                  href={`tel:${cleanPhone}`}
                  className="group/btn relative flex h-[44px] items-center justify-center gap-2 overflow-hidden rounded-[6px] bg-[#1E40AF] px-4 text-[14px] font-semibold text-white"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E3A8A] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
                  />
                  <Phone className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">Call For Order</span>
                </a>
              </div>

              {/* Brand Badge BELOW Action Buttons (logo only when available) */}
              {product.brand ? (
                <div className="mt-5">
                  <Link
                    href={`/products?brand=${product.brand.slug}`}
                    aria-label={`Brand: ${product.brand.name}`}
                    className="inline-flex items-center gap-2.5 rounded-[6px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3.5 py-2 text-[14px] text-[var(--pm-text)] transition-colors hover:border-[var(--pm-primary)]"
                  >
                    <span className="font-medium text-[var(--pm-text-muted)]">
                      Brand:
                    </span>
                    {product.brand.logo ? (
                      <img
                        src={product.brand.logo}
                        alt={product.brand.name}
                        className="h-10 w-auto max-w-[180px] border-0 object-contain"
                      />
                    ) : (
                      <span className="font-semibold text-[var(--pm-text)]">
                        {product.brand.name}
                      </span>
                    )}
                  </Link>
                </div>
              ) : null}

              {/* Trust Highlights */}
              <div className="mt-6 grid grid-cols-1 gap-2.5 rounded-[6px] bg-[var(--pm-bg)] p-3.5 text-[13px] text-[var(--pm-text)] sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                  <span>100% Pure &amp; Lab Tested</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                  <span>Fast Home Delivery</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                  <span>Happy Return Policy</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Description & Policy Tabs */}
        <div className="mt-6 rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-4 sm:p-6">
          <div className="mb-4 flex gap-6 border-b border-[var(--pm-border)]">
            <button
              type="button"
              onClick={() => setActiveTab("description")}
              className={`border-b-2 pb-2.5 text-[15px] font-semibold transition-colors ${
                activeTab === "description"
                  ? "border-[var(--pm-primary)] text-[var(--pm-primary)]"
                  : "border-transparent text-[var(--pm-text-muted)] hover:text-[var(--pm-text)]"
              }`}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("policy")}
              className={`border-b-2 pb-2.5 text-[15px] font-semibold transition-colors ${
                activeTab === "policy"
                  ? "border-[var(--pm-primary)] text-[var(--pm-primary)]"
                  : "border-transparent text-[var(--pm-text-muted)] hover:text-[var(--pm-text)]"
              }`}
            >
              Delivery &amp; Return
            </button>
          </div>

          {activeTab === "description" ? (
            product.description ? (
              <div
                className="prose prose-sm max-w-none text-[14px] leading-relaxed text-[var(--pm-text)]"
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            ) : (
              <div className="prose prose-sm max-w-none text-[14px] leading-relaxed text-[var(--pm-text)]">
                <p>{product.shortDescription || product.name}</p>
              </div>
            )
          ) : (
            <div className="space-y-2 text-[14px] leading-relaxed text-[var(--pm-text-muted)]">
              <p>
                <strong className="text-[var(--pm-text)]">Delivery:</strong>{" "}
                Inside Dhaka within 24–48 hours, Nationwide within 2–4 working
                days.
              </p>
              <p>
                <strong className="text-[var(--pm-text)]">Happy Return:</strong>{" "}
                If you receive a damaged or incorrect product, contact us within
                3 days for a hassle-free replacement or refund.
              </p>
            </div>
          )}
        </div>

        {/* Customer Reviews (existing Storify backend + interactive Write a Review) */}
        <div className="mt-6 rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-4 sm:p-6">
          <ReviewsListLazy productId={product._id} locale={locale} />
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 ? (
          <section className="mt-8">
            <div className="relative mb-4 flex items-center justify-between border-b border-[var(--pm-border)] pb-3">
              <h2 className="relative text-[18px] font-bold text-[var(--pm-text)] md:text-[20px]">
                Related Products
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[13px] left-0 h-[4px] w-[40px] rounded-[30px] bg-[var(--pm-primary)]"
                />
              </h2>
              <Link
                href={
                  product.category
                    ? `/products?category=${product.category.slug}`
                    : "/products"
                }
                className="text-[12px] font-medium uppercase tracking-[0.7px] text-[var(--pm-primary)] underline underline-offset-4 hover:text-[var(--pm-text)]"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
              {relatedProducts.map((item) => (
                <StandardProductCard key={item._id} product={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
