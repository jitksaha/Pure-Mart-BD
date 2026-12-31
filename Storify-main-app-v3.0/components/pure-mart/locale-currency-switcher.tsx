"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Globe, Search, X } from "lucide-react";
import { useLanguage, swapLocaleInPathname } from "@/providers/language-provider";
import { useCurrency } from "@/providers/currency-provider";
import { usePathname, useRouter } from "@/hooks/use-locale-navigation";

type SwitcherTab = "language" | "currency";

interface SwitcherLayoutProps {
  dropDirection?: "down" | "up";
  align?: "left" | "right";
}

export function LocaleCurrencySwitchers({
  dropDirection = "down",
  align = "right",
}: SwitcherLayoutProps) {
  const { language, languages } = useLanguage();
  const { currency, currencies, setCurrency } = useCurrency();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SwitcherTab>("language");
  const [query, setQuery] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const closeMenu = () => {
    setOpen(false);
    setQuery("");
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open, activeTab]);

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return languages;
    return languages.filter(
      (lang) =>
        lang.nativeName.toLowerCase().includes(q) ||
        lang.name.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [languages, query]);

  const filteredCurrencies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return currencies;
    return currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [currencies, query]);

  const handleLanguageSelect = (nextLocale: string) => {
    closeMenu();
    if (nextLocale !== language.code) {
      router.push(swapLocaleInPathname(pathname, language.code, nextLocale));
    }
  };

  const handleCurrencySelect = (nextCode: string) => {
    setCurrency(nextCode, true);
    closeMenu();
  };

  const positionClass =
    dropDirection === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5";
  const alignClass = align === "left" ? "left-0" : "right-0";

  return (
    <div ref={rootRef} className="relative inline-block text-left">
      <button
        type="button"
        aria-label="Language and Currency"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? closeMenu() : setOpen(true))}
        className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--pm-border)] bg-[var(--pm-surface)] px-3 text-sm font-medium text-[var(--selector-text)] hover:border-[var(--pm-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--selector-focus-ring)]"
      >
        <Globe
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 text-[var(--selector-muted)]"
        />
        <span className="font-semibold leading-none">
          {language.code.toUpperCase()}
        </span>
        <span aria-hidden="true" className="text-[var(--selector-muted)]">
          /
        </span>
        <span className="font-semibold leading-none">{currency.code}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          className={`h-3.5 w-3.5 shrink-0 text-[var(--selector-muted)] transition-transform duration-150 motion-reduce:transition-none ${
            open ? "rotate-180" : ""
          }`}
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div
          className={`absolute z-50 w-[264px] rounded-[var(--selector-radius)] bg-[var(--selector-bg)] p-2 shadow-[0_0_0_1px_var(--selector-ring),var(--selector-shadow)] ${positionClass} ${alignClass}`}
        >
          {/* Segmented Tabs: Language | Currency */}
          <div
            role="tablist"
            aria-label="Region settings"
            className="mb-2 grid grid-cols-2 gap-1 rounded-[var(--selector-item-radius)] bg-[var(--selector-hover-bg)]/60 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "language"}
              onClick={() => {
                setActiveTab("language");
                setQuery("");
              }}
              className={`rounded-[6px] py-1.5 text-sm font-medium focus-visible:outline-none ${
                activeTab === "language"
                  ? "bg-[var(--pm-primary)] font-semibold text-[var(--pm-on-primary)]"
                  : "text-[var(--selector-muted)] hover:text-[var(--selector-text)]"
              }`}
            >
              Language
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "currency"}
              onClick={() => {
                setActiveTab("currency");
                setQuery("");
              }}
              className={`rounded-[6px] py-1.5 text-sm font-medium focus-visible:outline-none ${
                activeTab === "currency"
                  ? "bg-[var(--pm-primary)] font-semibold text-[var(--pm-on-primary)]"
                  : "text-[var(--selector-muted)] hover:text-[var(--selector-text)]"
              }`}
            >
              Currency
            </button>
          </div>

          {/* Search Input */}
          <div className="relative mb-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--selector-muted)]"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label={
                activeTab === "language"
                  ? "Search language"
                  : "Search currency"
              }
              className="h-8 w-full rounded-[var(--selector-item-radius)] border border-[var(--pm-border)] bg-[var(--pm-surface)] pl-8 pr-7 text-sm text-[var(--selector-text)] placeholder:text-[var(--selector-muted)] focus:border-[var(--pm-primary)] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-[var(--selector-muted)] hover:text-[var(--selector-text)]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          {/* Options List */}
          <ul
            id={listId}
            role="listbox"
            aria-label={
              activeTab === "language" ? "Languages" : "Currencies"
            }
            className="flex max-h-[216px] flex-col gap-1 overflow-y-auto"
          >
            {activeTab === "language" ? (
              filteredLanguages.length === 0 ? (
                <li className="px-3 py-2 text-center text-sm text-[var(--selector-muted)]">
                  No matching languages
                </li>
              ) : (
                filteredLanguages.map((lang) => {
                  const selected = lang.code === language.code;
                  return (
                    <li key={lang.code} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => handleLanguageSelect(lang.code)}
                        className={`flex w-full items-center justify-between gap-3 rounded-[var(--selector-item-radius)] px-3 py-1 text-left text-sm font-medium focus-visible:outline-none ${
                          selected
                            ? "bg-[var(--pm-primary)]/10 text-[var(--pm-primary)]"
                            : "text-[var(--selector-text)] hover:bg-[var(--selector-hover-bg)] active:bg-[var(--selector-active-bg)]"
                        }`}
                      >
                        <span className="truncate">
                          {lang.flag} {lang.nativeName}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                            selected ? "bg-[var(--selector-check-bg)]" : ""
                          }`}
                        >
                          {selected ? (
                            <svg
                              viewBox="0 0 12 12"
                              fill="none"
                              className="h-2.5 w-2.5 text-[var(--selector-check-fg)]"
                            >
                              <path
                                d="M2.5 6.2L4.9 8.5L9.5 3.6"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  );
                })
              )
            ) : filteredCurrencies.length === 0 ? (
              <li className="px-3 py-2 text-center text-sm text-[var(--selector-muted)]">
                No matching currencies
              </li>
            ) : (
              filteredCurrencies.map((c) => {
                const selected = c.code === currency.code;
                return (
                  <li key={c.code} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleCurrencySelect(c.code)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[var(--selector-item-radius)] px-3 py-1 text-left text-sm font-medium focus-visible:outline-none ${
                        selected
                          ? "bg-[var(--pm-primary)]/10 text-[var(--pm-primary)]"
                          : "text-[var(--selector-text)] hover:bg-[var(--selector-hover-bg)] active:bg-[var(--selector-active-bg)]"
                      }`}
                    >
                      <span className="truncate">
                        {c.code} ({c.symbol}) — {c.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          selected ? "bg-[var(--selector-check-bg)]" : ""
                        }`}
                      >
                        {selected ? (
                          <svg
                            viewBox="0 0 12 12"
                            fill="none"
                            className="h-2.5 w-2.5 text-[var(--selector-check-fg)]"
                          >
                            <path
                              d="M2.5 6.2L4.9 8.5L9.5 3.6"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
