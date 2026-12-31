"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import {
  ArrowRight,
  ArrowUpLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Loader2,
  Menu,
  Package,
  ScanSearch,
  Search,
  ShoppingCart,
  Smartphone,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { useAuth } from "@/hooks/use-auth";
import { useAppSettings } from "@/providers/app-settings-provider";
import { useMobileMenu } from "@/stores/mobile-menu";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { PURE_MART_NAV } from "./pure-mart-data";
import { LocaleCurrencySwitchers } from "./locale-currency-switcher";
import { PureMartQrCode } from "./pure-mart-qr-code";
import { usePureMartLocale } from "./pure-mart-i18n";

interface LiveSearchProduct {
  _id: string;
  name: string;
  slug: string;
  price: number;
  images?: string[];
  matchPercent?: number;
}

interface MegaMenuSubItem {
  id: string;
  title: string;
  href: string;
}

interface MegaMenuItem {
  id: string;
  title: string;
  href: string;
  image?: string;
  badge?: string;
  visible: boolean;
  children: MegaMenuSubItem[];
}

interface MegaMenuState {
  enabled: boolean;
  buttonLabel: string;
  showCategoryIcons: boolean;
  promoTitle: string;
  promoSubtitle: string;
  promoCtaLabel: string;
  promoHref: string;
  items: MegaMenuItem[];
}

export function PureMartHeader() {
  const router = useRouter();
  const { items } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { isAuthenticated, user } = useAuth();
  const { logoUrl, storeName } = useAppSettings();
  const activeLogo = logoUrl || "/pure-mart-bd/logo.png";
  const activeStoreName = storeName || "Pure Mart BD";
  const { isOpen: isMenuOpen, setOpen: setMenuOpen } = useMobileMenu();
  const { tr, navLabel } = usePureMartLocale();
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // Real-time search suggestions state
  const [suggestions, setSuggestions] = useState<LiveSearchProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  // Visual image search popover state
  const [visualOpen, setVisualOpen] = useState(false);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualDragging, setVisualDragging] = useState(false);
  const [visualQuery, setVisualQuery] = useState("");
  const [visualResults, setVisualResults] = useState<LiveSearchProduct[]>([]);
  const [visualPreview, setVisualPreview] = useState<string | null>(null);
  const [visualError, setVisualError] = useState("");

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [megaMenu, setMegaMenu] = useState<MegaMenuState>({
    enabled: false,
    buttonLabel: "All Categories",
    showCategoryIcons: true,
    promoTitle: "Pure Mart BD Organics",
    promoSubtitle: "100% Pure & Lab-Tested Food Essentials",
    promoCtaLabel: "Explore Offers",
    promoHref: "/collections/offer-zone",
    items: [],
  });
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeMegaIdx, setActiveMegaIdx] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/mega-menu", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json?.data) return;
        setMegaMenu(json.data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [items],
  );

  // Debounced real-time product search as user types
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products?search=${encodeURIComponent(trimmed)}&limit=7&cardFieldsOnly=true`,
          { signal: controller.signal },
        );
        const json = await res.json().catch(() => null);
        const list = Array.isArray(json?.data?.data)
          ? json.data.data
          : Array.isArray(json?.data)
            ? json.data
            : [];
        setSuggestions(
          list.map((p: { _id: string; name?: string; title?: string; slug?: string; price?: number; images?: string[] }) => ({
            _id: String(p._id),
            name: p.name || p.title || "Product",
            slug: p.slug || String(p._id),
            price: Number(p.price ?? 0),
            images: Array.isArray(p.images) ? p.images : [],
          })),
        );
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setSearching(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Close dropdown / visual popover on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
        setVisualOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchFocused(false);
        setVisualOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Global paste support when visual search popover is open
  useEffect(() => {
    if (!visualOpen) return;
    const onPaste = (e: globalThis.ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files || []).find((f) =>
        f.type.startsWith("image/"),
      );
      if (file) {
        e.preventDefault();
        void runVisualSearch(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [visualOpen]);

  const runVisualSearch = async (file: File) => {
    setVisualError("");
    setVisualLoading(true);
    setVisualResults([]);
    setVisualPreview(URL.createObjectURL(file));

    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/products/visual-search", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Visual search failed");
      }
      setVisualQuery(json?.data?.query || "");
      const list = Array.isArray(json?.data?.products) ? json.data.products : [];
      setVisualResults(
        list.map((p: { _id: string; name?: string; title?: string; slug?: string; price?: number; images?: string[]; matchPercent?: number }) => ({
          _id: String(p._id),
          name: p.name || p.title || "Product",
          slug: p.slug || String(p._id),
          price: Number(p.price ?? 0),
          images: Array.isArray(p.images) ? p.images : [],
          matchPercent: typeof p.matchPercent === "number" ? p.matchPercent : undefined,
        })),
      );
    } catch (err) {
      setVisualError(
        err instanceof Error ? err.message : "Could not analyze image",
      );
    } finally {
      setVisualLoading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setVisualDragging(false);
    const file = Array.from(e.dataTransfer.files || []).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) void runVisualSearch(file);
  };

  const handlePasteBox = (e: ClipboardEvent<HTMLDivElement>) => {
    const file = Array.from(e.clipboardData.files || []).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) {
      e.preventDefault();
      void runVisualSearch(file);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchFocused(false);
    router.push(
      trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products",
    );
  };

  const renderHighlighted = (text: string, term: string) => {
    const q = term.trim();
    if (!q) return text;
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <strong className="font-bold text-[var(--pm-text)]">
          {text.slice(idx, idx + q.length)}
        </strong>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <>
      <header className="relative z-50 w-full bg-[var(--pm-surface)]">
        {/* Desktop Top Utility Bar (compact 64px) */}
        <div className="hidden border-b border-[var(--pm-border)] bg-[var(--pm-surface)] md:block">
          <div className="mx-auto flex h-[64px] max-w-[1320px] items-center justify-between gap-4 px-4">
            {/* Logo */}
            <Link
              href="/"
              className="flex shrink-0 items-center"
              aria-label={`${activeStoreName} Home`}
            >
              <img
                src={activeLogo}
                alt={activeStoreName}
                className="h-[44px] w-auto max-w-[155px] object-contain"
              />
            </Link>

            {/* Centered Search Bar with Real-Time Dropdown & Visual Image Search */}
            <div ref={searchContainerRef} className="relative min-w-0 flex-1 max-w-[620px]">
              <form
                onSubmit={handleSearch}
                className="relative flex h-[40px] w-full items-center rounded-[8px] border border-[var(--pm-border)] bg-[#f7f7f7] pr-1 transition-colors duration-200 hover:border-[var(--pm-primary)] focus-within:border-[var(--pm-primary)] focus-within:bg-[var(--pm-surface)]"
                role="search"
              >
                <input
                  type="search"
                  value={query}
                  onFocus={() => {
                    setSearchFocused(true);
                    setVisualOpen(false);
                  }}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchFocused(true);
                    setVisualOpen(false);
                  }}
                  placeholder={tr("Search in Pure Mart BD...", "Pure Mart BD-তে খুঁজুন...")}
                  aria-label="Search products"
                  className="h-full w-full bg-transparent pl-3.5 pr-1.5 text-[14px] text-[var(--pm-text)] placeholder:text-[var(--pm-text-muted)] focus:outline-none"
                />

                <div className="flex shrink-0 items-center gap-1.5 pr-0.5">
                  {/* Visual Image Search Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setVisualOpen((v) => !v);
                      setSearchFocused(false);
                    }}
                    aria-label="Search by image"
                    title="Search by image"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-[var(--pm-text)] transition-colors hover:bg-[var(--pm-primary)]/15 hover:text-[var(--pm-primary)]"
                  >
                    <ScanSearch className="h-4 w-4" strokeWidth={2} />
                  </button>

                  {/* Primary Search Submit Button (exact same size as visual search) */}
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[var(--pm-on-primary)] transition-opacity hover:opacity-90"
                  >
                    <Search className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </form>

              {/* Real-Time Search Suggestions Dropdown */}
              {searchFocused && query.trim().length > 0 ? (
                <div className="absolute left-0 right-0 top-[44px] z-50 overflow-hidden rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
                  {searching ? (
                    <div className="flex items-center gap-2 px-4 py-3 text-[13px] text-[var(--pm-text-muted)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--pm-primary)]" />
                      <span>Searching Pure Mart BD...</span>
                    </div>
                  ) : suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-[13px] text-[var(--pm-text-muted)]">
                      No matching products found for &ldquo;{query.trim()}&rdquo;
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--pm-border)]/60">
                      {suggestions.map((item) => (
                        <li key={item._id}>
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={() => setSearchFocused(false)}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px] text-[var(--pm-text-muted)] transition-colors hover:bg-[var(--pm-secondary)]/15"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <Search className="h-4 w-4 shrink-0 text-[var(--pm-text-muted)]" />
                              {item.images?.[0] ? (
                                <img
                                  src={item.images[0]}
                                  alt={item.name}
                                  className="h-8 w-8 shrink-0 rounded object-contain"
                                />
                              ) : null}
                              <span className="truncate text-[var(--pm-text)]">
                                {renderHighlighted(item.name, query)}
                              </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="text-[13px] font-semibold text-[var(--pm-primary)]">
                                ৳{item.price.toLocaleString("en-US")}
                              </span>
                              <ArrowUpLeft className="h-4 w-4 text-[var(--pm-text-muted)]" />
                            </div>
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link
                          href={`/products?search=${encodeURIComponent(query.trim())}`}
                          onClick={() => setSearchFocused(false)}
                          className="block bg-[var(--pm-bg)] px-4 py-2.5 text-center text-[13px] font-semibold text-[var(--pm-primary)] hover:underline"
                        >
                          See all results for &ldquo;{query.trim()}&rdquo; →
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>
              ) : null}

              {/* Visual Image Search Popover (AliExpress style with pointer caret) */}
              {visualOpen ? (
                <div
                  onPaste={handlePasteBox}
                  className="absolute right-[38px] top-[48px] z-50 w-[min(92vw,390px)] rounded-[14px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5 shadow-[0_14px_38px_rgba(0,0,0,0.14)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[7px] right-[11px] h-3.5 w-3.5 rotate-45 border-l border-t border-[var(--pm-border)] bg-[var(--pm-surface)]"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-bold text-[var(--pm-text)]">
                        Search by image
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[var(--pm-text-muted)]">
                        Find pure products on Pure Mart BD using any photo
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVisualOpen(false)}
                      aria-label="Close image search"
                      className="rounded p-1 text-[var(--pm-text-muted)] hover:text-[var(--pm-text)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setVisualDragging(true);
                    }}
                    onDragLeave={() => setVisualDragging(false)}
                    onDrop={handleDrop}
                    className={`mt-4 flex flex-col items-center justify-center rounded-[10px] border-2 border-dashed px-4 py-6 text-center transition-colors ${
                      visualDragging
                        ? "border-[var(--pm-primary)] bg-[var(--pm-secondary)]/15"
                        : "border-[var(--pm-border)] bg-[var(--pm-bg)]/50"
                    }`}
                  >
                    {visualPreview ? (
                      <img
                        src={visualPreview}
                        alt="Uploaded preview"
                        className="mb-3 h-16 w-16 rounded-[8px] border border-[var(--pm-border)] object-cover"
                      />
                    ) : (
                      <ImageIcon className="mb-2 h-9 w-9 text-[var(--pm-text-muted)]/60" />
                    )}
                    <p className="text-[13px] font-medium text-[var(--pm-text)]">
                      Drag an image here
                    </p>
                    <span className="my-1 text-[12px] text-[var(--pm-text-muted)]">
                      or
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void runVisualSearch(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={visualLoading}
                      className="mt-1 rounded-full bg-[var(--pm-primary)] px-5 py-2 text-[13px] font-semibold text-[var(--pm-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      {visualLoading ? "Analyzing..." : "Upload a photo"}
                    </button>
                  </div>

                  <p className="mt-2.5 text-center text-[11px] text-[var(--pm-text-muted)]">
                    *For a quick search hit CTRL+V to paste an image
                  </p>

                  {visualError ? (
                    <p className="mt-2 text-center text-[12px] font-medium text-red-600">
                      {visualError}
                    </p>
                  ) : null}

                  {visualLoading ? (
                    <div className="mt-3 flex items-center justify-center gap-2 text-[13px] text-[var(--pm-text-muted)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--pm-primary)]" />
                      <span>Matching products...</span>
                    </div>
                  ) : visualResults.length > 0 ? (
                    <div className="mt-3 border-t border-[var(--pm-border)] pt-3">
                      <div className="mb-2 flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[var(--pm-text)]">
                          Matches for &ldquo;{visualQuery}&rdquo;
                        </span>
                        <Link
                          href={`/products?search=${encodeURIComponent(visualQuery)}`}
                          onClick={() => setVisualOpen(false)}
                          className="font-semibold text-[var(--pm-primary)] hover:underline"
                        >
                          View all →
                        </Link>
                      </div>
                      <div className="max-h-[190px] space-y-2 overflow-y-auto">
                        {visualResults.slice(0, 4).map((item) => (
                          <Link
                            key={item._id}
                            href={`/products/${item.slug}`}
                            onClick={() => setVisualOpen(false)}
                            className="flex items-center gap-2.5 rounded-[6px] border border-[var(--pm-border)] p-1.5 hover:border-[var(--pm-primary)]"
                          >
                            <img
                              src={
                                item.images?.[0] ||
                                "/pure-mart-bd/products/sundarban-honey-1kg.svg"
                              }
                              alt={item.name}
                              className="h-10 w-10 shrink-0 rounded object-contain"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-medium text-[var(--pm-text)]">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2">
                                <span className="text-[12px] font-bold text-[var(--pm-primary)]">
                                  ৳{item.price.toLocaleString("en-US")}
                                </span>
                                {item.matchPercent ? (
                                  <span className="rounded bg-[var(--pm-secondary)]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pm-primary)]">
                                    {item.matchPercent}% match
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Right Cluster: Download App + Compact Language/Currency + Utility Icons */}
            <div className="flex shrink-0 items-center gap-3">
            {/* Download Pure Mart App Pill + Hover QR Popover */}
            <div className="group/app relative hidden shrink-0 xl:block">
              <Link
                href="/download"
                aria-label="Download Pure Mart App"
                className="flex items-center gap-1.5 rounded-[7px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-2.5 py-1 text-left transition-colors hover:border-[var(--pm-primary)]"
              >
                <Smartphone
                  className="h-4 w-4 shrink-0 text-[var(--pm-text)]"
                  strokeWidth={1.75}
                />
                <div className="leading-none">
                  <span className="block text-[9px] font-medium text-[var(--pm-text-muted)]">
                    {tr("Download", "ডাউনলোড")}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-semibold text-[var(--pm-primary)]">
                    {tr("Pure Mart App", "Pure Mart অ্যাপ")}
                  </span>
                </div>
              </Link>

              {/* Hover QR Card */}
              <div className="invisible absolute right-0 top-full z-50 pt-2 opacity-0 transition-all duration-200 group-hover/app:visible group-hover/app:opacity-100">
                <div className="flex w-[400px] items-center gap-4 rounded-[14px] bg-[var(--pm-surface)] p-4 shadow-[0_14px_36px_rgba(17,24,39,0.14)] ring-1 ring-[var(--pm-border)]">
                  {/* Real Scannable QR Code for https://puremartbd.com/download */}
                  <PureMartQrCode
                    url="https://puremartbd.com/download"
                    size={116}
                  />

                  {/* Right Copy + Store Badges */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[15px] font-semibold leading-snug text-[var(--pm-text)]">
                      {tr("Download The Pure Mart App", "Pure Mart অ্যাপ ডাউনলোড করুন")}
                    </h4>
                    <p className="mt-1 text-[12px] leading-relaxed text-[var(--pm-text-muted)]">
                      {tr(
                        "Scan the QR code with your phone camera or any QR code scanner",
                        "আপনার ফোনের ক্যামেরা বা যেকোনো QR স্ক্যানার দিয়ে স্ক্যান করুন"
                      )}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Link
                        href="/download"
                        aria-label="Download on the App Store"
                        className="inline-block shrink-0 transition-opacity hover:opacity-90"
                      >
                        <img
                          src="https://ghorerbazar.com/assets/images/app-store.svg"
                          alt="Download on the App Store"
                          className="h-[34px] w-auto object-contain"
                        />
                      </Link>
                      <Link
                        href="/download"
                        aria-label="Get it on Google Play"
                        className="inline-block shrink-0 transition-opacity hover:opacity-90"
                      >
                        <img
                          src="https://ghorerbazar.com/assets/images/google-play.svg"
                          alt="Get it on Google Play"
                          className="h-[34px] w-auto object-contain"
                        />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Utility Icons (compact icon-over-label) */}
            <nav
              aria-label="Account and store utilities"
              className="flex shrink-0 items-center gap-3.5"
            >
              <div className="hidden lg:flex">
                <LocaleCurrencySwitchers dropDirection="down" align="right" />
              </div>

              <Link
                href="/track-order"
                className="group flex flex-col items-center text-[var(--pm-text)] transition-colors duration-300 hover:text-[var(--pm-primary)]"
              >
                <Package className="h-[20px] w-[20px]" strokeWidth={1.75} />
                <span className="mt-1 text-[13px] font-normal leading-none">
                  {tr("Track Order", "অর্ডার ট্র্যাক")}
                </span>
              </Link>

              <Link
                href={isAuthenticated ? "/account" : "/login"}
                className="group flex flex-col items-center text-[var(--pm-text)] transition-colors duration-300 hover:text-[var(--pm-primary)]"
              >
                <User className="h-[20px] w-[20px]" strokeWidth={1.75} />
                <span className="mt-1 text-[13px] font-normal leading-none">
                  {isAuthenticated
                    ? user?.name?.split(" ")[0] || tr("Account", "অ্যাকাউন্ট")
                    : tr("Sign In", "সাইন ইন")}
                </span>
              </Link>

              <Link
                href="/account/wishlist"
                className="group relative flex flex-col items-center text-[var(--pm-text)] transition-colors duration-300 hover:text-[var(--pm-primary)]"
              >
                <div className="relative">
                  <Heart className="h-[20px] w-[20px]" strokeWidth={1.75} />
                  {wishlistItems.length > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[10px] font-semibold leading-none text-[var(--pm-on-primary)]">
                      {wishlistItems.length}
                    </span>
                  ) : null}
                </div>
                <span className="mt-1 text-[13px] font-normal leading-none">
                  {tr("Wishlist", "উইশলিস্ট")}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="group relative flex flex-col items-center text-[var(--pm-text)] transition-colors duration-300 hover:text-[var(--pm-primary)]"
                aria-label="Open shopping cart"
              >
                <div className="relative">
                  <ShoppingCart className="h-[20px] w-[20px]" strokeWidth={1.75} />
                  <span className="absolute -right-2 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[10px] font-semibold leading-none text-[var(--pm-on-primary)]">
                    {itemCount}
                  </span>
                </div>
                <span className="mt-1 text-[13px] font-normal leading-none">
                  {tr("Cart", "কার্ট")}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="group flex flex-col items-center text-[var(--pm-text)] transition-colors duration-300 hover:text-[var(--pm-primary)]"
                aria-label="More categories"
              >
                <Menu className="h-[20px] w-[20px]" strokeWidth={1.75} />
                <span className="mt-1 text-[13px] font-normal leading-none">
                  {tr("More", "আরও")}
                </span>
              </button>
            </nav>
            </div>
          </div>
        </div>

        {/* Mobile Header (<=767px: 53px) */}
        <div className="flex h-[53px] items-center justify-between border-b border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="p-1 text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6"
              aria-hidden="true"
            >
              <line
                x1="3"
                y1="6.5"
                x2="16"
                y2="6.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="7"
                y1="12"
                x2="21"
                y2="12"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="3"
                y1="17.5"
                x2="16"
                y2="17.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <Link href="/" aria-label={`${activeStoreName} Home`} className="flex items-center">
            <img
              src={activeLogo}
              alt={activeStoreName}
              className="h-[36px] w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/track-order"
              aria-label={tr("Track Order", "অর্ডার ট্র্যাক")}
              className="p-1 text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
            >
              <Package className="h-5 w-5" strokeWidth={2} />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
              className="relative p-1 text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
            >
              <ShoppingCart className="h-5 w-5" strokeWidth={2} />
              <span className="absolute -right-1 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[10px] font-semibold text-[var(--pm-on-primary)]">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Sticky Category Navigation Bar */}
      <div className="sticky top-0 z-40 hidden w-full bg-[var(--pm-primary)] text-[var(--pm-on-primary)] shadow-sm md:block">
        <nav
          aria-label="Product categories"
          className="relative mx-auto flex h-[44px] max-w-[1320px] items-center justify-between gap-4 px-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            {/* Dynamic Rokomari-Style Mega Menu Trigger */}
            {megaMenu.enabled ? (
              <div
                className="relative shrink-0"
                onMouseEnter={() => {
                  setMegaOpen(true);
                  setActiveMegaIdx(0);
                }}
                onMouseLeave={() => setMegaOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setMegaOpen((o) => !o)}
                  aria-expanded={megaOpen}
                  className="inline-flex h-[32px] items-center gap-2 rounded-[6px] bg-white/12 px-3 text-[13px] font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <LayoutGrid className="h-4 w-4 text-[var(--pm-accent)]" />
                  <span>{megaMenu.buttonLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 opacity-80 transition-transform duration-200 ${
                      megaOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {megaOpen && megaMenu.items.length > 0 ? (
                  <div className="absolute left-0 top-full z-50 pt-1.5">
                    <div className="flex w-[min(1040px,calc(100vw-2rem))] overflow-hidden rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] text-[var(--pm-text)] shadow-[0_20px_50px_rgba(0,0,0,0.18)]">
                      {/* Left Column: Parent Categories */}
                      <div className="max-h-[430px] w-[265px] shrink-0 overflow-y-auto border-r border-[var(--pm-border)] bg-[var(--pm-bg)]/60 p-2">
                        {megaMenu.items.map((cat, idx) => {
                          const isActive = idx === activeMegaIdx;
                          return (
                            <Link
                              key={cat.id}
                              href={cat.href}
                              onMouseEnter={() => setActiveMegaIdx(idx)}
                              onClick={() => setMegaOpen(false)}
                              className={`flex items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium transition-colors ${
                                isActive
                                  ? "bg-[var(--pm-surface)] text-[var(--pm-primary)] shadow-xs"
                                  : "text-[var(--pm-text)] hover:bg-[var(--pm-surface)]/70"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                {megaMenu.showCategoryIcons ? (
                                  cat.image ? (
                                    <img
                                      src={cat.image}
                                      alt=""
                                      className="h-5 w-5 shrink-0 rounded object-cover"
                                    />
                                  ) : (
                                    <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                                  )
                                ) : null}
                                <span className="truncate">{cat.title}</span>
                                {cat.badge ? (
                                  <span className="rounded bg-[#E67E22]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#D35400]">
                                    {cat.badge}
                                  </span>
                                ) : null}
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            </Link>
                          );
                        })}
                      </div>

                      {/* Right Pane: Subcategories + Promo Card */}
                      {(() => {
                        const activeCat =
                          megaMenu.items[activeMegaIdx] || megaMenu.items[0];
                        return (
                          <div className="flex flex-1 flex-col justify-between p-6">
                            <div>
                              <div className="flex items-center justify-between border-b border-[var(--pm-border)] pb-3">
                                <h3 className="text-[16px] font-bold text-[var(--pm-text)]">
                                  {activeCat.title}
                                </h3>
                                <Link
                                  href={activeCat.href}
                                  onClick={() => setMegaOpen(false)}
                                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--pm-primary)] hover:underline"
                                >
                                  <span>View All</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              </div>

                              {activeCat.children.length > 0 ? (
                                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
                                  {activeCat.children.map((sub) => (
                                    <Link
                                      key={sub.id}
                                      href={sub.href}
                                      onClick={() => setMegaOpen(false)}
                                      className="rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--pm-text-muted)] transition-colors hover:bg-[var(--pm-bg)] hover:text-[var(--pm-primary)]"
                                    >
                                      {sub.title}
                                    </Link>
                                  ))}
                                </div>
                              ) : (
                                <div className="mt-6 rounded-[8px] border border-dashed border-[var(--pm-border)] bg-[var(--pm-bg)]/50 p-5 text-[13px] text-[var(--pm-text-muted)]">
                                  Explore all curated products in{" "}
                                  <span className="font-semibold text-[var(--pm-text)]">
                                    {activeCat.title}
                                  </span>
                                  .
                                </div>
                              )}
                            </div>

                            {/* Bottom Promo Strip */}
                            <Link
                              href={megaMenu.promoHref}
                              onClick={() => setMegaOpen(false)}
                              className="mt-6 flex items-center justify-between gap-4 rounded-[10px] bg-[var(--pm-primary)] px-5 py-3.5 text-white transition-opacity hover:opacity-95"
                            >
                              <div className="flex items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--pm-accent)]" />
                                <div>
                                  <p className="text-[14px] font-bold">
                                    {megaMenu.promoTitle}
                                  </p>
                                  <p className="text-[12px] text-white/80">
                                    {megaMenu.promoSubtitle}
                                  </p>
                                </div>
                              </div>
                              <span className="shrink-0 rounded-[6px] bg-[#E67E22] px-3.5 py-1.5 text-[12px] font-semibold text-white">
                                {megaMenu.promoCtaLabel}
                              </span>
                            </Link>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <ul className="flex min-w-0 flex-1 items-center gap-x-5 overflow-x-auto scrollbar-none lg:gap-x-[22px] lg:overflow-visible">
            {PURE_MART_NAV.filter(
              (item) => item.label !== "Offer Zone" && item.label !== "Brands",
            ).map((item) => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              return (
                <li key={item.label} className="group relative shrink-0">
                  <Link
                    href={item.href}
                    className="flex items-center gap-1 py-[17px] text-[14px] font-normal leading-[1.1] tracking-[-0.009em] text-[var(--pm-on-primary)] transition-colors duration-200 hover:text-[var(--pm-accent)]"
                  >
                    <span>{navLabel(item.label)}</span>
                    {hasChildren ? (
                      <ChevronDown className="h-3.5 w-3.5 opacity-80 transition-transform duration-200 group-hover:rotate-180" />
                    ) : null}
                  </Link>

                  {hasChildren ? (
                    <div className="invisible absolute left-0 top-full z-50 min-w-[225px] rounded-b-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-1.5 opacity-0 shadow-[0_6px_28px_rgba(0,0,0,0.12)] transition-all duration-200 group-hover:visible group-hover:opacity-100">
                      <ul className="space-y-0.5">
                        {item.children!.map((sub) => (
                          <li key={sub.label}>
                            <Link
                              href={sub.href}
                              className="block rounded-[6px] px-3.5 py-2 text-[14px] font-normal leading-snug text-[var(--pm-text)] transition-colors hover:bg-[var(--pm-secondary)]/25 hover:text-[var(--pm-primary)]"
                            >
                              {navLabel(sub.label)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
            </ul>
          </div>

          {/* Right-side separated Offer Zone & Brands buttons */}
          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/collections/offer-zone"
              className="group/btn relative overflow-hidden rounded-[6px] bg-[#E67E22] px-3.5 py-1.5 text-[13px] font-semibold text-white"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#D35400] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
              />
              <span className="relative z-10">{tr("Offer Zone", "অফার জোন")}</span>
            </Link>
            <Link
              href="/brands"
              className="group/btn relative overflow-hidden rounded-[6px] border border-[var(--pm-secondary)] bg-transparent px-3.5 py-1.5 text-[13px] font-semibold text-[var(--pm-on-primary)] transition-colors duration-200 hover:text-[var(--pm-on-secondary)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[var(--pm-secondary)] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
              />
              <span className="relative z-10">{tr("Brands", "ব্র্যান্ডস")}</span>
            </Link>
          </div>
        </nav>
      </div>

      {/* Mobile / "More" Slide-Out Category Drawer */}
      {isMenuOpen ? (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setMenuOpen(false)}
          />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            className="fixed right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:text-white"
          >
            <X className="h-6 w-6" strokeWidth={1.75} />
          </button>
          <aside className="relative z-10 flex h-full w-[315px] max-w-[84vw] flex-col overflow-y-auto bg-[var(--pm-surface)] px-4 pb-8 pt-5 shadow-2xl">
            {/* Greeting / Sign In Gradient Card */}
            <Link
              href={isAuthenticated ? "/account" : "/login"}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3.5 rounded-[12px] bg-gradient-to-r from-[var(--pm-primary)] to-[#215949] px-4 py-3.5 text-[var(--pm-on-primary)] shadow-sm"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/90 text-[var(--pm-primary)]">
                <User className="h-6 w-6" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 leading-tight">
                <span className="block text-[15px] font-semibold">
                  {isAuthenticated && user?.name
                    ? tr(`Hello, ${user.name.split(" ")[0]}!`, `হ্যালো, ${user.name.split(" ")[0]}!`)
                    : tr("Hello there!", "হ্যালো!")}
                </span>
                <span className="mt-0.5 block text-[13px] text-white/85">
                  {isAuthenticated
                    ? tr("My Account", "আমার অ্যাকাউন্ট")
                    : tr("Sign in", "সাইন ইন")}
                </span>
              </div>
            </Link>

            {/* Category List Card */}
            <div className="mt-4 rounded-[12px] bg-[#f5f6f7] px-4 py-1">
              {PURE_MART_NAV.map((item) => {
                const hasChildren = Boolean(item.children?.length);
                const isExpanded = expandedCat === item.label;
                return (
                  <div
                    key={item.label}
                    className="border-b border-[#e5e7eb] last:border-b-0"
                  >
                    <div className="flex items-center justify-between py-3">
                      <Link
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className={`flex-1 text-[14px] transition-colors ${
                          isExpanded
                            ? "font-medium text-[var(--pm-primary)]"
                            : "font-normal text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
                        }`}
                      >
                        {item.label}
                      </Link>
                      {hasChildren ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCat(isExpanded ? null : item.label)
                          }
                          aria-label={`Toggle ${item.label}`}
                          aria-expanded={isExpanded}
                          className="p-1 text-[var(--pm-text-muted)]"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-[var(--pm-primary)]" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                      ) : null}
                    </div>
                    {hasChildren && isExpanded ? (
                      <ul className="space-y-2.5 pb-3.5 pl-4">
                        {item.children!.map((sub) => (
                          <li key={sub.label}>
                            <Link
                              href={sub.href}
                              onClick={() => setMenuOpen(false)}
                              className="block text-[14px] font-normal text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
                            >
                              {sub.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Quick Links Section */}
            <div className="mt-6">
              <h3 className="text-[16px] font-semibold text-[var(--pm-text-muted)]">
                {tr("Quick Links", "কুইক লিংকস")}
              </h3>
              <span
                aria-hidden="true"
                className="mt-1.5 mb-3 block h-[3px] w-[42px] rounded-full bg-[var(--pm-primary)]"
              />

              <div className="space-y-3 rounded-[12px] bg-[#f5f6f7] p-4">
                <Link
                  href="/account/wishlist"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 text-[15px] text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
                >
                  <Heart className="h-5 w-5 text-[var(--pm-primary)]" strokeWidth={1.75} />
                  <span>{tr("Wishlists", "উইশলিস্ট")}</span>
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 text-[15px] text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
                >
                  <HelpCircle className="h-5 w-5 text-[var(--pm-primary)]" strokeWidth={1.75} />
                  <span>{tr("Faqs", "জিজ্ঞাসা")}</span>
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 text-[15px] text-[var(--pm-text)] hover:text-[var(--pm-primary)]"
                >
                  <Info className="h-5 w-5 text-[var(--pm-primary)]" strokeWidth={1.75} />
                  <span>{tr("About Us", "আমাদের সম্পর্কে")}</span>
                </Link>
              </div>
            </div>

            {/* Compact Language & Currency Switcher */}
            <div className="mt-5 flex items-center justify-between rounded-[12px] bg-[#f5f6f7] px-4 py-3">
              <span className="text-[13px] font-medium text-[var(--pm-text-muted)]">
                {tr("Region", "ভাষা ও মুদ্রা")}
              </span>
              <LocaleCurrencySwitchers dropDirection="up" align="right" />
            </div>
          </aside>
        </div>
      ) : null}

      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </>
  );
}
