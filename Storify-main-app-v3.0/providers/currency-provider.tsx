"use client";

import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { formatCurrency } from "@/lib/intl/money";
import { CURRENCIES, resolveCurrency, type Currency } from "@/lib/intl/currencies";

/**
 * Currency Configuration
 *
 * Display metadata for the currencies the admin can pick as the store default
 * lives in `@/lib/intl/currencies` so server components can resolve the same symbol
 * and locale. The store-wide currency is admin-controlled only (settings.general
 * .defaultCurrency) — customers cannot choose a display currency, so there is
 * no client-side persistence and no conversion: prices are stored and shown in
 * the store currency as-is.
 */

export const CUSTOMER_CURRENCY_STORAGE_KEY = "storify_customer_currency";

/** Approximate conversion multipliers from base store currency (BDT). */
const BDT_CONVERSION_RATES: Record<string, number> = {
  BDT: 1,
  USD: 1 / 120,
  EUR: 1 / 130,
  GBP: 1 / 152,
  INR: 1 / 1.43,
  AED: 1 / 32.67,
  SAR: 1 / 32,
  CAD: 1 / 86,
  AUD: 1 / 78,
  SGD: 1 / 89,
  MYR: 1 / 27,
  JPY: 1.28,
};

function convertFromBdt(amount: number, targetCode: string): number {
  const rate = BDT_CONVERSION_RATES[targetCode.toUpperCase()];
  if (!rate || rate === 1) return amount;
  return amount * rate;
}

interface CurrencyState {
  currency: Currency;
  setCurrency: (code: string, persistCustomerChoice?: boolean) => void;
  formatPrice: (price: number) => string;
}

export function getSavedCustomerCurrency(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(CUSTOMER_CURRENCY_STORAGE_KEY);
    return saved ? saved.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export const useCurrencyStore = create<CurrencyState>()((set, get) => ({
  currency: CURRENCIES[0],

  setCurrency: (code: string, persistCustomerChoice = false) => {
    const currency = resolveCurrency(code);
    if (persistCustomerChoice && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          CUSTOMER_CURRENCY_STORAGE_KEY,
          currency.code
        );
      } catch {
        // Ignore storage quota / privacy mode errors
      }
    }
    set((state) =>
      state.currency.code === currency.code ? state : { currency },
    );
  },

  // Decimal places are left to Intl, which knows the ISO 4217 minor units of
  // every currency (JPY 0, KWD 3, USD 2) — including codes an admin adds that
  // aren't in CURRENCIES.
  formatPrice: (price: number) => {
    const { currency } = get();
    const converted = convertFromBdt(price, currency.code);
    return formatCurrency(converted, currency.code, currency.locale);
  },
}));

let hydratedSavedCurrency = false;

/**
 * Hook to access the store currency and price formatter.
 *
 * Subscribes to the whole store so consumers that only destructure
 * `formatPrice` still re-render when the currency changes.
 */
export function useCurrency() {
  const { currency, setCurrency, formatPrice } = useCurrencyStore();

  useEffect(() => {
    if (hydratedSavedCurrency) return;
    hydratedSavedCurrency = true;
    if (
      typeof window !== "undefined" &&
      /^\/(?:[a-z]{2}\/)?(?:admin|vendor|pos)(?:\/|$)/i.test(
        window.location.pathname
      )
    ) {
      return;
    }
    const saved = getSavedCustomerCurrency();
    if (saved && saved !== currency.code) {
      setCurrency(saved, false);
    }
  }, [currency.code, setCurrency]);

  return {
    currency,
    currencies: CURRENCIES,
    setCurrency,
    formatPrice,
  };
}

/**
 * Price formatter pinned to an explicit currency code.
 *
 * Boost purchases freeze the currency they were priced/charged in, so a
 * historical row must be formatted with THAT code — formatting it with the
 * store's current default silently relabels every past amount the moment an
 * admin switches the store currency. Falls back to the store formatter when no
 * code is given (legacy rows written before the field).
 */
export function useCurrencyFormatter(currencyCode?: string | null) {
  const { formatPrice } = useCurrency();

  return useMemo(() => {
    const normalized = String(currencyCode || "").toUpperCase();
    if (!normalized) return formatPrice;

    const currency = resolveCurrency(normalized);
    return (price: number) =>
      formatCurrency(price, currency.code, currency.locale);
  }, [currencyCode, formatPrice]);
}
