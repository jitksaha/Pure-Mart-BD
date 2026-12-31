"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppSettings } from "@/providers/app-settings-provider";
import {
  getSavedCustomerCurrency,
  useCurrencyStore,
} from "@/providers/currency-provider";

const BACKOFFICE_ROUTE_RE = /^\/(?:[a-z]{2}\/)?(?:admin|vendor|pos)(?:\/|$)/i;

function normalizeCurrencyCode(code: string | undefined) {
  return String(code || "BDT").toUpperCase();
}

function applyCurrency(code: string) {
  const store = useCurrencyStore.getState();
  if (store.currency.code !== code) {
    store.setCurrency(code);
  }
}

export function CurrencyApplier() {
  const pathname = usePathname();
  const { defaultCurrency, isLoading } = useAppSettings();
  const isBackoffice = BACKOFFICE_ROUTE_RE.test(pathname || "");

  useState(() => {
    if (!isLoading) {
      applyCurrency(normalizeCurrencyCode(defaultCurrency));
    }
    return null;
  });

  useEffect(() => {
    if (isLoading) return;
    const storeCurrency = normalizeCurrencyCode(defaultCurrency);
    if (isBackoffice) {
      applyCurrency(storeCurrency);
      return;
    }
    const customerChoice = getSavedCustomerCurrency();
    applyCurrency(customerChoice || storeCurrency);
  }, [defaultCurrency, isBackoffice, isLoading]);

  return null;
}
