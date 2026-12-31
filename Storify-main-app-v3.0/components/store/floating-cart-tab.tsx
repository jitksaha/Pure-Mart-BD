"use client";

import { useState, useMemo } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useCurrency } from "@/providers/currency-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";

/**
 * Sticky right-edge floating cart tab inspired by Ghorer Bazar.
 * Displays live item count and formatted subtotal, opening CartDrawer on click.
 */
export function FloatingCartTab() {
  const [open, setOpen] = useState(false);
  const { items, subtotal } = useCart();
  const { formatPrice } = useCurrency();
  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [items],
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open shopping cart (${itemCount} items)`}
        className="fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 flex-col overflow-hidden rounded-l-lg border border-r-0 border-[var(--pm-primary)] bg-[var(--pm-surface)] shadow-lg transition-transform hover:-translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pm-primary)] md:flex"
      >
        <div className="flex flex-col items-center gap-1 bg-[var(--pm-primary)] px-3 py-2 text-[var(--pm-on-primary)]">
          <ShoppingBag className="h-5 w-5" strokeWidth={2} />
          <span className="text-xs font-semibold leading-tight">
            {itemCount} {itemCount === 1 ? "Item" : "Items"}
          </span>
        </div>
        <div className="bg-[var(--pm-surface)] px-2.5 py-1.5 text-center text-xs font-semibold text-[var(--pm-text)]">
          {formatPrice(subtotal)}
        </div>
      </button>

      <CartDrawer open={open} onOpenChange={setOpen} />
    </>
  );
}
