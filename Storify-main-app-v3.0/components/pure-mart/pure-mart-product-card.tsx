"use client";

import { useState } from "react";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import { Flame, ShoppingCart } from "lucide-react";
import { useCartActions } from "@/hooks/use-cart";
import { useCurrency } from "@/providers/currency-provider";
import { toast } from "@/components/ui/toast-notification";
import { usePureMartLocale } from "./pure-mart-i18n";

export interface PureMartProductItem {
  _id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice?: number;
  image: string;
  tags?: string[];
  vendorId?: string;
}

function formatBDT(amount: number, decimals = false) {
  return `৳${amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`;
}

function discountPercent(price: number, comparePrice?: number) {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export function StandardProductCard({ product }: { product: PureMartProductItem }) {
  const { addItem } = useCartActions();
  const { formatPrice } = useCurrency();
  const { tr } = usePureMartLocale();
  const [adding, setAdding] = useState(false);
  const pct = discountPercent(product.price, product.comparePrice);
  const badgeTag = product.tags?.find((t) =>
    ["New Arrival", "Free Delivery", "Best Selling", "PRE ORDER", "Offered Items"].includes(t),
  );

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addItem({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image,
        vendorId: product.vendorId || "",
      });
      toast.success(tr(`${product.name} added to cart`, `${product.name} কার্টে যোগ করা হয়েছে`));
    } catch {
      toast.error(tr("Could not add item to cart", "কার্টে যোগ করা যায়নি"));
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group flex h-full flex-col justify-between rounded-[4px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-2 transition-shadow duration-300 hover:shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-square w-full overflow-hidden rounded-[4px] bg-[var(--pm-surface)]"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
          {badgeTag ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-[var(--pm-primary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pm-on-primary)]">
              {badgeTag}
            </span>
          ) : pct > 0 ? (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-[var(--pm-secondary)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pm-on-secondary)]">
              {tr(`Save ${pct}%`, `সাশ্রয় ${pct}%`)}
            </span>
          ) : null}
        </Link>

        <div className="mt-2 px-1">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 min-h-[40px] text-[14px] font-medium leading-[1.4] text-[var(--pm-text)] transition-colors duration-200 hover:text-[var(--pm-primary)]"
          >
            {product.name}
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="text-[16px] font-bold text-[var(--pm-primary)]">
              {formatPrice(product.price)}
            </span>
            {product.comparePrice && product.comparePrice > product.price ? (
              <del className="text-[13px] font-normal text-[var(--pm-text-muted)]">
                {formatPrice(product.comparePrice)}
              </del>
            ) : null}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={adding}
        className="group/btn relative mt-3 flex h-[34px] w-full items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-[4px] border border-[var(--pm-primary)] bg-transparent px-2.5 text-[13px] font-semibold text-[var(--pm-primary)] transition-colors duration-200 hover:text-[var(--pm-on-primary)] disabled:opacity-60 md:h-[40px] md:text-[14px]"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[var(--pm-primary)] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
        />
        <ShoppingCart className="relative z-10 h-4 w-4" />
        <span className="relative z-10">{adding ? tr("Adding...", "যোগ হচ্ছে...") : tr("Add To Cart", "কার্টে যোগ করুন")}</span>
      </button>
    </div>
  );
}

export function TopSellingCard({ product }: { product: PureMartProductItem }) {
  const { addItem } = useCartActions();
  const { formatPrice } = useCurrency();
  const { tr } = usePureMartLocale();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const saveAmount =
    product.comparePrice && product.comparePrice > product.price
      ? product.comparePrice - product.price
      : 0;

  const handleAdd = async (goCheckout = false) => {
    setAdding(true);
    try {
      await addItem({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image,
        vendorId: product.vendorId || "",
      });
      if (goCheckout) {
        router.push("/checkout");
      } else {
        toast.success(`${product.name} added to cart`);
      }
    } catch {
      toast.error("Could not add item to cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="group relative flex flex-col gap-4 overflow-hidden rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3 transition-shadow duration-300 hover:shadow-[0_8px_28px_rgba(0,0,0,0.08)] sm:flex-row sm:items-center sm:gap-6 sm:p-0">
      {/* Best Selling badge */}
      <span className="absolute right-0 top-0 z-10 inline-flex items-center gap-1 rounded-bl-[8px] rounded-tr-[8px] bg-[var(--pm-sale)] px-2.5 py-1 text-[12px] font-bold text-white">
        <Flame className="h-3.5 w-3.5 fill-current" />
        {tr("Best Selling", "সর্বাধিক বিক্রিত")}
      </span>

      {/* Left 300x300 Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[8px] bg-[var(--pm-surface)] sm:h-[260px] sm:w-[260px] lg:h-[300px] lg:w-[300px]"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-400 ease-out group-hover:scale-[1.06]"
        />
      </Link>

      {/* Right Details */}
      <div className="flex flex-1 flex-col justify-center sm:pr-5">
        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 text-[18px] font-semibold leading-[1.3] text-[var(--pm-text)] transition-colors duration-200 hover:text-[var(--pm-primary)] lg:text-[20px]"
        >
          {product.name}
        </Link>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <span className="text-[18px] font-bold text-[var(--pm-primary)]">
            {formatPrice(product.price)}
          </span>
          {product.comparePrice && product.comparePrice > product.price ? (
            <del className="text-[18px] font-medium text-[var(--pm-text-muted)]">
              {formatPrice(product.comparePrice)}
            </del>
          ) : null}
          {saveAmount > 0 ? (
            <span className="rounded-full bg-[var(--pm-accent)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--pm-text)]">
              {tr(`Save ${formatPrice(saveAmount)}`, `সাশ্রয় ${formatPrice(saveAmount)}`)}
            </span>
          ) : null}
        </div>

        <div className="mt-[24px] flex items-center gap-2 lg:mt-[30px]">
          <button
            type="button"
            onClick={() => handleAdd(false)}
            disabled={adding}
            className="group/btn relative flex h-[40px] flex-1 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-[6px] border border-[var(--pm-primary)] bg-transparent px-2.5 text-[13px] font-semibold text-[var(--pm-primary)] transition-colors duration-200 hover:text-[var(--pm-on-primary)] disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[var(--pm-primary)] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
            />
            <ShoppingCart className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10">{tr("Add To Cart", "কার্টে যোগ করুন")}</span>
          </button>

          <button
            type="button"
            onClick={() => handleAdd(true)}
            disabled={adding}
            className="group/btn relative flex h-[40px] flex-1 items-center justify-center overflow-hidden whitespace-nowrap rounded-[6px] bg-[var(--pm-primary)] px-2.5 text-[13px] font-semibold text-[var(--pm-on-primary)] disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E5445] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
            />
            <span className="relative z-10">{tr("Buy now", "এখনই কিনুন")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ComboDealCard({ product }: { product: PureMartProductItem }) {
  const { formatPrice } = useCurrency();
  const { tr } = usePureMartLocale();
  const pct = discountPercent(product.price, product.comparePrice);

  return (
    <div className="group flex h-full flex-col justify-between overflow-hidden rounded-[4px] border border-[var(--pm-border)] bg-[var(--pm-surface)]">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block h-[220px] w-full overflow-hidden bg-[var(--pm-surface)] p-2 sm:h-[240px]"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
          {pct > 0 ? (
            <span className="absolute left-0 top-0 rounded-br-[12px] bg-[var(--pm-secondary)] px-2 py-1 text-[10px] font-semibold text-[var(--pm-on-secondary)]">
              {tr(`Save ${pct}%`, `সাশ্রয় ${pct}%`)}
            </span>
          ) : null}
          <span className="absolute right-0 top-0 rounded-bl-[12px] bg-[var(--pm-primary)] px-2 py-1 text-[10px] font-semibold text-[var(--pm-on-primary)]">
            {tr("Combo Offer", "কম্বো অফার")}
          </span>
        </Link>

        <div className="px-3 pt-2">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 min-h-[42px] text-[15px] font-semibold leading-[1.35] text-[var(--pm-text)] transition-colors duration-200 hover:text-[var(--pm-primary)]"
          >
            {product.name}
          </Link>

          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[18px] font-semibold text-[var(--pm-primary)]">
              {formatPrice(product.price)}
            </span>
            {product.comparePrice && product.comparePrice > product.price ? (
              <del className="text-[14px] text-[var(--pm-text-muted)]">
                {formatPrice(product.comparePrice)}
              </del>
            ) : null}
          </div>
        </div>
      </div>

      <div className="p-3 pt-2">
        <Link
          href={`/products/${product.slug}`}
          className="group/btn relative block w-full overflow-hidden rounded-[4px] bg-[var(--pm-primary)] py-2 text-center text-[12px] font-semibold text-[var(--pm-on-primary)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E5445] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
          />
          <span className="relative z-10">{tr("View Details", "বিস্তারিত দেখুন")}</span>
        </Link>
      </div>
    </div>
  );
}
