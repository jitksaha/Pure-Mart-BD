"use client";

import { useState, useMemo } from "react";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import { Home, Menu, Search, ShoppingCart, User } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useMobileMenu } from "@/stores/mobile-menu";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { usePureMartLocale } from "./pure-mart-i18n";

/**
 * Sticky mobile bottom navigation bar matching Ghorer Bazar (.sticky-footer.style-1):
 * Visible <768px, fixed bottom, height 55px, background #f48721, 5 items:
 * HOME, MENU, CART (with #222831 count badge), SEARCH, ACCOUNT.
 */
export function PureMartBottomNav() {
  const router = useRouter();
  const { items } = useCart();
  const { isAuthenticated } = useAuth();
  const setMenuOpen = useMobileMenu((s) => s.setOpen);
  const [cartOpen, setCartOpen] = useState(false);
  const { tr } = usePureMartLocale();

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [items],
  );

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-50 flex h-[55px] items-center justify-around bg-[var(--pm-primary)] px-2 pb-[env(safe-area-inset-bottom)] text-[var(--pm-on-primary)] shadow-[0_-2px_10px_rgba(0,0,0,0.08)] md:hidden"
      >
        <Link
          href="/"
          className="flex flex-1 flex-col items-center justify-center py-1 text-[var(--pm-on-primary)]"
        >
          <Home className="h-4 w-4" strokeWidth={2} />
          <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.025em] leading-none">
            {tr("HOME", "হোম")}
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex flex-1 flex-col items-center justify-center py-1 text-[var(--pm-on-primary)]"
        >
          <Menu className="h-4 w-4" strokeWidth={2} />
          <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.025em] leading-none">
            {tr("MENU", "মেনু")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-1 flex-col items-center justify-center py-1 text-[var(--pm-on-primary)]"
          aria-label="Open cart"
        >
          <div className="relative">
            <ShoppingCart className="h-4 w-4" strokeWidth={2} />
            <span className="absolute -right-2.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pm-accent)] text-[10px] font-semibold leading-none text-[var(--pm-text)]">
              {itemCount}
            </span>
          </div>
          <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.025em] leading-none">
            {tr("CART", "কার্ট")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => router.push("/products")}
          className="flex flex-1 flex-col items-center justify-center py-1 text-[var(--pm-on-primary)]"
        >
          <Search className="h-4 w-4" strokeWidth={2} />
          <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.025em] leading-none">
            {tr("SEARCH", "খুঁজুন")}
          </span>
        </button>

        <Link
          href={isAuthenticated ? "/account" : "/login"}
          className="flex flex-1 flex-col items-center justify-center py-1 text-[var(--pm-on-primary)]"
        >
          <User className="h-4 w-4" strokeWidth={2} />
          <span className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.025em] leading-none">
            {tr("ACCOUNT", "অ্যাকাউন্ট")}
          </span>
        </Link>
      </nav>

      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </>
  );
}
