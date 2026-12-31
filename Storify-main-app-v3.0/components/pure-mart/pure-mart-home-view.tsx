"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@/components/language/link";
import type { SectionInstance } from "@/lib/storefront/sections/types";
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Star } from "lucide-react";
import {
  FEATURED_CATEGORIES_DATA,
  HERO_DESKTOP_SLIDES,
  HERO_MOBILE_SLIDES,
  HERO_SIDE_PROMO,
  OUR_BRANDS_DATA,
  PROMO_MOBILE_BANNER,
  TESTIMONIALS_DATA,
} from "./pure-mart-data";
import {
  ComboDealCard,
  StandardProductCard,
  TopSellingCard,
  type PureMartProductItem,
} from "./pure-mart-product-card";
import { usePureMartLocale } from "./pure-mart-i18n";

export interface PureMartHomeData {
  topSelling: PureMartProductItem[];
  honey: PureMartProductItem[];
  combos: PureMartProductItem[];
  dates: PureMartProductItem[];
  cooking: PureMartProductItem[];
  organic: PureMartProductItem[];
  justForYou: PureMartProductItem[];
}

function SectionHeading({
  title,
  href,
  ctaLabel,
}: {
  title: string;
  href: string;
  ctaLabel?: string;
}) {
  const { tr } = usePureMartLocale();
  const label = ctaLabel ?? tr("VIEW ALL ITEMS", "সব পণ্য দেখুন");
  return (
    <div className="relative mb-4 flex items-center justify-between border-b border-[var(--pm-border)] pb-3">
      <h2 className="relative text-[16px] font-semibold text-[var(--pm-text)] md:text-[20px] md:font-bold">
        {title}
        <span
          aria-hidden="true"
          className="absolute -bottom-[13px] left-0 h-[4px] w-[40px] rounded-[30px] bg-[var(--pm-primary)]"
        />
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.7px] text-[var(--pm-primary)] transition-colors duration-200 hover:text-[var(--pm-text)]"
      >
        <span className="underline underline-offset-4">{label}</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function ProductCarouselSection({
  title,
  href,
  products,
  autoplayMs,
}: {
  title: string;
  href: string;
  products: PureMartProductItem[];
  autoplayMs: number;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || products.length <= 2) return;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const step = el.clientWidth * 0.6;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [autoplayMs, paused, products.length]);

  if (!products.length) return null;

  return (
    <section
      className="py-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1320px] px-4">
        <SectionHeading title={title} href={href} />
        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scrollbar-none md:gap-5"
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="w-[calc(50%-8px)] shrink-0 snap-start sm:w-[calc(33.333%-14px)] lg:w-[calc(20%-16px)]"
            >
              <StandardProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const DEFAULT_SECTION_ORDER: Array<{ id: string; type: string }> = [
  { id: "pmbd-hero", type: "slideshow" },
  { id: "pmbd-categories", type: "category-list" },
  { id: "pmbd-top-selling", type: "product-group" },
  { id: "pmbd-brands", type: "brand-list" },
  { id: "pmbd-collections", type: "featured-collection" },
  { id: "pmbd-promo-banner", type: "promotion-banner" },
  { id: "pmbd-testimonials", type: "testimonials" },
];

export function PureMartHomeView({
  data,
  sections,
  extraSections,
}: {
  data: PureMartHomeData;
  sections?: SectionInstance[];
  extraSections?: Record<string, ReactNode>;
}) {
  const { tr } = usePureMartLocale();
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [showAllJustForYou, setShowAllJustForYou] = useState(false);
  const catTrackRef = useRef<HTMLDivElement>(null);

  const heroSection = sections?.find(
    (s) => s.id === "pmbd-hero" || s.type === "slideshow",
  );
  const rawHeroBlocks =
    heroSection?.blocks?.filter(
      (b) =>
        b.visible !== false &&
        typeof b.settings?.image === "string" &&
        b.settings.image.trim(),
    ) ?? [];
  const customHeroSlides = rawHeroBlocks.map((b, idx) => {
    const rawImage = String(b.settings.image).trim();
    const matchedDefault = HERO_DESKTOP_SLIDES.find(
      (s) => s.image === rawImage,
    );
    const fallback = HERO_DESKTOP_SLIDES[idx % HERO_DESKTOP_SLIDES.length];
    return {
      image: rawImage,
      href:
        typeof b.settings.link === "string" && b.settings.link.trim()
          ? b.settings.link
          : matchedDefault?.href || fallback?.href || "/products",
      alt:
        typeof b.settings.alt === "string" && b.settings.alt.trim()
          ? b.settings.alt
          : matchedDefault?.alt || fallback?.alt || "Pure Mart BD Banner",
      badge:
        typeof b.settings.badge === "string"
          ? b.settings.badge
          : matchedDefault?.badge,
      title:
        typeof b.settings.title === "string"
          ? b.settings.title
          : matchedDefault?.title,
      subtitle:
        typeof b.settings.subtitle === "string"
          ? b.settings.subtitle
          : matchedDefault?.subtitle,
      cta:
        typeof b.settings.cta === "string"
          ? b.settings.cta
          : matchedDefault?.cta,
    };
  });

  const activeDesktopSlides: Array<{
    image: string;
    href: string;
    alt: string;
    badge?: string;
    title?: string;
    subtitle?: string;
    cta?: string;
  }> = customHeroSlides.length > 0 ? customHeroSlides : HERO_DESKTOP_SLIDES;

  useEffect(() => {
    if (heroPaused || activeDesktopSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIdx((i) => (i + 1) % activeDesktopSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroPaused, activeDesktopSlides.length]);

  const scrollCategories = (dir: -1 | 1) => {
    const el = catTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  const visibleJustForYou = showAllJustForYou
    ? data.justForYou
    : data.justForYou.slice(0, 10);

  const activeSections: Array<{
    id: string;
    type: string;
    settings?: Record<string, unknown>;
  }> =
    Array.isArray(sections) && sections.length > 0
      ? sections.filter((s) => s.visible !== false)
      : DEFAULT_SECTION_ORDER;

  const pmbdHero = (
    <>
      {/* 1. Hero Section (.hero.style-7: 2/3 Carousel + 1/3 Side Promo) */}
      <section className="pt-5 pb-4">
        <div className="mx-auto max-w-[1320px] px-4">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left 8-col Carousel */}
            <div
              className="group relative overflow-hidden rounded-[8px] lg:col-span-8"
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
            >
              {/* Desktop slides */}
              <div className="hidden aspect-[2.5/1] w-full overflow-hidden rounded-[8px] md:block">
                <div
                  className="flex h-full transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(-${heroIdx * 100}%)` }}
                >
                  {activeDesktopSlides.map((slide, idx) => (
                    <Link
                      key={idx}
                      href={slide.href}
                      className="relative block h-full w-full shrink-0"
                    >
                      <img
                        src={slide.image}
                        alt={slide.alt}
                        loading="eager"
                        fetchPriority={idx === 0 ? "high" : "auto"}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                      {slide.title ? (
                        <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#163D32]/90 via-[#163D32]/60 to-transparent px-10">
                          <div className="mb-3 flex items-center gap-2.5">
                            <img
                              src="/pure-mart-bd/logo.png"
                              alt="Pure Mart BD"
                              className="h-8 w-auto rounded-[6px] bg-white/95 px-2.5 py-1 object-contain shadow-xs"
                            />
                            {slide.badge ? (
                              <span className="rounded-full bg-[#D8C8A8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#163D32]">
                                {slide.badge}
                              </span>
                            ) : null}
                          </div>
                          <h2 className="max-w-[460px] text-[30px] font-bold leading-tight text-white lg:text-[34px]">
                            {slide.title}
                          </h2>
                          {slide.subtitle ? (
                            <p className="mt-2 max-w-[420px] text-[14px] text-white/90">
                              {slide.subtitle}
                            </p>
                          ) : null}
                          {slide.cta ? (
                            <span className="mt-4 inline-flex w-fit items-center rounded-[6px] bg-[#E67E22] px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm">
                              {slide.cta}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Mobile slides */}
              <div className="aspect-[16/9] w-full overflow-hidden rounded-[8px] md:hidden">
                <div
                  className="flex h-full transition-transform duration-300 ease-out"
                  style={{ transform: `translateX(-${heroIdx * 100}%)` }}
                >
                  {(customHeroSlides.length > 0
                    ? customHeroSlides
                    : HERO_MOBILE_SLIDES
                  ).map((slide, idx) => (
                    <Link
                      key={idx}
                      href={slide.href}
                      className="relative block h-full w-full shrink-0"
                    >
                      <img
                        src={slide.image}
                        alt={slide.alt}
                        loading="eager"
                        fetchPriority={idx === 0 ? "high" : "auto"}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                      {slide.title ? (
                        <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#163D32]/90 via-[#163D32]/55 to-transparent p-5">
                          <img
                            src="/pure-mart-bd/logo.png"
                            alt="Pure Mart BD"
                            className="mb-2 h-7 w-fit rounded bg-white/95 px-2 py-0.5 object-contain"
                          />
                          <h2 className="max-w-[260px] text-[18px] font-bold leading-snug text-white">
                            {slide.title}
                          </h2>
                          {slide.cta ? (
                            <span className="mt-2.5 inline-flex w-fit rounded-[6px] bg-[#E67E22] px-3.5 py-1.5 text-[12px] font-semibold text-white">
                              {slide.cta}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Prev / Next square arrows (show on hover) */}
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setHeroIdx(
                    (i) => (i - 1 + activeDesktopSlides.length) % activeDesktopSlides.length,
                  )
                }
                className="absolute left-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center bg-[var(--pm-surface)] text-[var(--pm-primary)] opacity-0 shadow transition-all duration-200 hover:bg-[var(--pm-primary)] hover:text-[var(--pm-on-primary)] group-hover:opacity-100 lg:h-10 lg:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() =>
                  setHeroIdx((i) => (i + 1) % activeDesktopSlides.length)
                }
                className="absolute right-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center bg-[var(--pm-surface)] text-[var(--pm-primary)] opacity-0 shadow transition-all duration-200 hover:bg-[var(--pm-primary)] hover:text-[var(--pm-on-primary)] group-hover:opacity-100 lg:h-10 lg:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {/* Pagination Dots */}
              <div className="absolute bottom-4 left-6 flex items-center gap-2">
                {activeDesktopSlides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setHeroIdx(idx)}
                    className={`h-2 w-2 rounded-full transition-colors ${
                      idx === heroIdx ? "bg-[var(--pm-primary)]" : "bg-white/80"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Right 4-col Vertical Promo Card (desktop >=992px) */}
            <Link
              href={HERO_SIDE_PROMO.href}
              className="relative hidden overflow-hidden rounded-[8px] lg:col-span-4 lg:block"
            >
              <img
                src={HERO_SIDE_PROMO.image}
                alt={HERO_SIDE_PROMO.alt}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
              />
              <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#163D32]/90 via-[#163D32]/35 to-black/20 p-5">
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/pure-mart-bd/logo.png"
                    alt="Pure Mart BD"
                    className="h-7 w-auto rounded bg-white/95 px-2 py-0.5 object-contain shadow-xs"
                  />
                  <span className="rounded-full bg-[#D8C8A8] px-2.5 py-0.5 text-[11px] font-bold text-[#163D32]">
                    {HERO_SIDE_PROMO.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-[20px] font-bold leading-snug text-white">
                    {HERO_SIDE_PROMO.title}
                  </h3>
                  <p className="mt-1 text-[13px] text-white/85">
                    {HERO_SIDE_PROMO.subtitle}
                  </p>
                  <span className="mt-3 inline-flex rounded-[6px] bg-[#E67E22] px-4 py-1.5 text-[13px] font-semibold text-white">
                    {HERO_SIDE_PROMO.cta}
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </>
  );

  const pmbdCategories = (
    <>
      {/* 2. Featured Categories (.category.style-3) */}
      <section className="py-4">
        <div className="mx-auto max-w-[1320px] px-4">
          <h2 className="mb-3 text-center text-[18px] font-medium text-[var(--pm-text)] md:text-[22px]">
            {tr("Featured Categories", "জনপ্রিয় ক্যাটাগরি")}
          </h2>
          <div className="relative">
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="Previous categories"
              className="absolute -left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[var(--pm-on-primary)] shadow transition-colors duration-200 hover:bg-[#1E5445] hover:text-[var(--pm-on-primary)] md:-left-4"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              ref={catTrackRef}
              className="flex gap-4 overflow-x-auto px-2 py-2 scrollbar-none"
            >
              {FEATURED_CATEGORIES_DATA.map((cat) => (
                <Link
                  key={cat.name}
                  href={`/products?category=${cat.slug}`}
                  className="group flex w-[110px] shrink-0 flex-col items-center text-center md:w-[148px]"
                >
                  <div className="h-[100px] w-[100px] overflow-hidden rounded-[20px] bg-[var(--pm-surface)] shadow-sm md:h-[142px] md:w-[142px]">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-[14px] font-medium leading-[1.2] text-[var(--pm-text)] transition-colors duration-200 group-hover:text-[var(--pm-primary)] md:text-[16px]">
                    {cat.name}
                  </p>
                </Link>
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="Next categories"
              className="absolute -right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--pm-primary)] text-[var(--pm-on-primary)] shadow transition-colors duration-200 hover:bg-[#1E5445] hover:text-[var(--pm-on-primary)] md:-right-4"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </>
  );

  const pmbdTopSelling = (
    <>
      {/* 3. Top Selling Products (2x2 Horizontal Grid) */}
      {data.topSelling.length > 0 ? (
        <section className="py-4">
          <div className="mx-auto max-w-[1320px] px-4">
            <h2 className="mb-4 text-center text-[18px] font-medium text-[var(--pm-text)] md:text-[22px]">
              {tr("Top Selling Products", "সর্বাধিক বিক্রিত পণ্য")}
            </h2>
            <div className="grid grid-cols-1 gap-3 md:gap-6 xl:grid-cols-2">
              {data.topSelling.slice(0, 4).map((product) => (
                <TopSellingCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );

  const pmbdBrands = (
    <>
      {/* 4. Our Brands (.brand-section.style-3) */}
      <section className="py-4">
        <div className="mx-auto max-w-[1320px] px-4">
          <SectionHeading
            title={tr("Our Brands", "আমাদের ব্র্যান্ডসমূহ")}
            href="/brands"
            ctaLabel={tr("SEE ALL", "সব দেখুন")}
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {OUR_BRANDS_DATA.slice(0, 4).map((brand) => (
              <Link
                key={brand.slug}
                href={`/products?brand=${brand.slug}`}
                className="flex h-[90px] items-center justify-center rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 transition-shadow duration-200 hover:shadow-md"
              >
                <img
                  src={brand.image}
                  alt={brand.name}
                  loading="lazy"
                  className="h-[80px] max-w-[124px] object-contain"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );

  const pmbdCollectionsPart1 = (
    <>
      {/* 5. All Natural Honey (5-col carousel, 3500ms) */}
      <ProductCarouselSection
        title={tr("All Natural Honey", "খাঁটি প্রাকৃতিক মধু")}
        href="/products?category=honey"
        products={data.honey}
        autoplayMs={3500}
      />

      {/* 6. Exclusive Combo Deals (.combo-section) */}
      {data.combos.length > 0 ? (
        <section className="py-4">
          <div className="mx-auto max-w-[1320px] px-4">
            <div
              className="rounded-[16px] border border-[var(--pm-border)] p-4 md:p-[40px]"
              style={{
                background:
                  "linear-gradient(135deg, color-mix(in srgb, var(--pm-accent) 45%, var(--pm-surface)), color-mix(in srgb, var(--pm-secondary) 16%, var(--pm-surface)))",
              }}
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-3 text-[16px] font-bold text-[var(--pm-text)] md:text-[22px]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[4px] bg-[var(--pm-primary)] text-[var(--pm-on-primary)] md:h-[38px] md:w-[38px]">
                    <Gift className="h-4 w-4 md:h-5 md:w-5" />
                  </span>
                  <span>Exclusive Combo Deals</span>
                </h2>
                <Link
                  href="/collections/exclusive-combo-deals"
                  className="group/btn relative inline-flex items-center gap-1.5 overflow-hidden rounded-[4px] bg-[var(--pm-primary)] px-3 py-2 text-[14px] font-medium text-[var(--pm-on-primary)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left scale-x-0 bg-[#1E5445] transition-transform duration-300 ease-out group-hover/btn:scale-x-100 motion-reduce:transition-none"
                  />
                  <span className="relative z-10">View All Combos</span>
                  <ArrowRight className="relative z-10 h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {data.combos.slice(0, 5).map((combo) => (
                  <ComboDealCard key={combo._id} product={combo} />
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 7. Premium Dates (5-col carousel, 3000ms) */}
      <ProductCarouselSection
        title={tr("Premium Dates", "প্রিমিয়াম খেজুর")}
        href="/products?category=dates"
        products={data.dates}
        autoplayMs={3000}
      />
    </>
  );

  const promoSection = sections?.find(
    (s) => s.id === "pmbd-promo-banner" || s.type === "promotion-banner",
  );
  const promoSettings = (promoSection?.settings ?? {}) as Record<string, unknown>;
  const promoSlides = Array.isArray(promoSettings.slides)
    ? (promoSettings.slides as Array<Record<string, unknown>>)
    : [];
  const firstPromoSlide =
    promoSlides.find((sl) => sl?.visible !== false) ?? promoSlides[0];
  const slideBg =
    firstPromoSlide?.background &&
    typeof firstPromoSlide.background === "object"
      ? (firstPromoSlide.background as Record<string, unknown>)
      : null;
  const slideTexts =
    firstPromoSlide?.texts && typeof firstPromoSlide.texts === "object"
      ? (firstPromoSlide.texts as Record<string, unknown>)
      : null;
  const slideElements =
    firstPromoSlide?.elements && typeof firstPromoSlide.elements === "object"
      ? (firstPromoSlide.elements as Record<string, unknown>)
      : null;
  const promoImage =
    (typeof slideBg?.image === "string" && slideBg.image.trim()
      ? slideBg.image.trim()
      : "") ||
    (typeof promoSettings.image === "string" && promoSettings.image.trim()
      ? promoSettings.image.trim()
      : "") ||
    "/pure-mart-bd/banners/promo-puremart.jpg";
  const promoHref =
    (typeof firstPromoSlide?.link === "string" && firstPromoSlide.link.trim()
      ? firstPromoSlide.link.trim()
      : "") ||
    (typeof promoSettings.link === "string" && promoSettings.link.trim()
      ? promoSettings.link.trim()
      : "") ||
    PROMO_MOBILE_BANNER.href;
  const promoHeading =
    slideElements?.heading === false
      ? ""
      : (typeof slideTexts?.heading === "string" && slideTexts.heading.trim()
          ? slideTexts.heading.trim()
          : "") ||
        (typeof promoSettings.heading === "string" && promoSettings.heading.trim()
          ? promoSettings.heading.trim()
          : "");
  const promoDescription =
    slideElements?.description === false
      ? ""
      : (typeof slideTexts?.description === "string" &&
        slideTexts.description.trim()
          ? slideTexts.description.trim()
          : "") ||
        (typeof promoSettings.subheading === "string" &&
        promoSettings.subheading.trim()
          ? promoSettings.subheading.trim()
          : "");
  const promoCta =
    slideElements?.cta === false
      ? ""
      : (typeof slideTexts?.cta === "string" && slideTexts.cta.trim()
          ? slideTexts.cta.trim()
          : "") ||
        (typeof promoSettings.ctaLabel === "string" &&
        promoSettings.ctaLabel.trim()
          ? promoSettings.ctaLabel.trim()
          : "");
  const promoAlt =
    (typeof firstPromoSlide?.alt === "string" && firstPromoSlide.alt.trim()
      ? firstPromoSlide.alt.trim()
      : "") ||
    promoHeading ||
    PROMO_MOBILE_BANNER.alt;

  const pmbdPromoBanner = (
    <>
      {/* 8. Mid-Page Promo Banner (after Combo Deals + Premium Dates, 100% synced with Promotion Banner editor) */}
      <section className="py-4">
        <div className="mx-auto max-w-[1320px] px-4">
          <Link
            href={promoHref}
            className="relative block overflow-hidden rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)]"
          >
            <img
              src={promoImage}
              alt={promoAlt}
              loading="lazy"
              className="aspect-[2.5/1] w-full object-cover md:aspect-[4.2/1]"
            />
            {promoHeading || promoDescription || promoCta ? (
              <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#163D32]/88 via-[#163D32]/55 to-transparent px-6 md:px-12">
                {promoHeading ? (
                  <h3 className="max-w-[520px] text-[18px] font-bold leading-snug text-white md:text-[28px]">
                    {promoHeading}
                  </h3>
                ) : null}
                {promoDescription ? (
                  <p className="mt-1.5 max-w-[480px] text-[12px] text-white/90 md:text-[14px]">
                    {promoDescription}
                  </p>
                ) : null}
                {promoCta ? (
                  <span className="mt-3 inline-flex w-fit items-center rounded-[6px] bg-[#E67E22] px-4 py-2 text-[12px] font-semibold text-white shadow-xs md:mt-4 md:px-5 md:text-[14px]">
                    {promoCta}
                  </span>
                ) : null}
              </div>
            ) : null}
          </Link>
        </div>
      </section>
    </>
  );

  const pmbdCollectionsPart2 = (
    <>
      {/* 9. Cooking Essentials (5-col carousel, 4500ms) */}
      <ProductCarouselSection
        title={tr("Cooking Essentials", "রান্নার প্রয়োজনীয় সামগ্রী")}
        href="/products?category=spices"
        products={data.cooking}
        autoplayMs={4500}
      />

      {/* 10. Organic Certified (5-col carousel, 4000ms) */}
      <ProductCarouselSection
        title={tr("Organic Certified", "অর্গানিক সার্টিফাইড")}
        href="/products?category=organic-certified"
        products={data.organic}
        autoplayMs={4000}
      />

      {/* 11. Just For You (5-col Grid + Load More) */}
      {visibleJustForYou.length > 0 ? (
        <section className="py-4">
          <div className="mx-auto max-w-[1320px] px-4">
            <SectionHeading
              title={tr("Just For You", "আপনার জন্য")}
              href="/products"
              ctaLabel={tr("View All Products", "সব পণ্য দেখুন")}
            />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
              {visibleJustForYou.map((product) => (
                <StandardProductCard key={product._id} product={product} />
              ))}
            </div>
            {!showAllJustForYou && data.justForYou.length > 10 ? (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllJustForYou(true)}
                  className="h-[44px] rounded-[30px] border border-[var(--pm-primary)] bg-transparent px-8 text-[14px] font-semibold text-[var(--pm-primary)] transition-colors duration-300 hover:bg-[var(--pm-primary)] hover:text-[var(--pm-on-primary)]"
                >
                  {tr("Load More", "আরও দেখুন")}
                </button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );

  const pmbdTestimonials = (
    <>
      {/* 12. Customer Testimonials (.testimonial.testimonial-style-1) */}
      <section className="py-6">
        <div className="mx-auto max-w-[1320px] px-4">
          <h2 className="mb-5 text-center text-[18px] font-medium text-[var(--pm-text)] md:text-[22px]">
            {tr("What Our Customers Say", "গ্রাহকদের মতামত")}
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {TESTIMONIALS_DATA.slice(0, 3).map((item) => (
              <div
                key={item.name}
                className="flex min-h-[224px] flex-col justify-between rounded-[16px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-6"
              >
                <div>
                  <div className="mb-3 flex items-center gap-1">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-[var(--pm-rating)] text-[var(--pm-rating)]"
                      />
                    ))}
                  </div>
                  <p className="line-clamp-4 text-[14px] leading-relaxed text-[var(--pm-text)]">
                    “{item.quote}”
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <img
                    src={item.avatar}
                    alt={item.name}
                    loading="lazy"
                    className="h-[60px] w-[60px] rounded-full object-cover"
                  />
                  <div>
                    <h5 className="text-[14px] font-medium leading-[1.2] text-[var(--pm-text)]">
                      {item.name}
                    </h5>
                    <span className="mt-1 block text-[12px] font-normal text-[var(--pm-text-muted)]">
                      {item.role}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );

  const sectionMap: Record<string, ReactNode> = {
    "pmbd-hero": pmbdHero,
    "pmbd-categories": pmbdCategories,
    "pmbd-top-selling": pmbdTopSelling,
    "pmbd-brands": pmbdBrands,
    "pmbd-collections": (
      <>
        {pmbdCollectionsPart1}
        {pmbdCollectionsPart2}
      </>
    ),
    "pmbd-promo-banner": pmbdPromoBanner,
    "pmbd-testimonials": pmbdTestimonials,
  };

  // Preserve the exact interleaved position of pmbd-promo-banner inside
  // pmbd-collections when using the default order.
  const isDefaultPromoPlacement =
    activeSections.findIndex((s) => s.id === "pmbd-collections") !== -1 &&
    activeSections.findIndex((s) => s.id === "pmbd-promo-banner") ===
      activeSections.findIndex((s) => s.id === "pmbd-collections") + 1;

  return (
    <div className="w-full bg-[var(--pm-bg)] pb-10 text-[var(--pm-text-muted)]">
      {activeSections.map((sec) => {
        if (isDefaultPromoPlacement && sec.id === "pmbd-collections") {
          return (
            <div key={sec.id}>
              {pmbdCollectionsPart1}
              {pmbdPromoBanner}
              {pmbdCollectionsPart2}
            </div>
          );
        }
        if (isDefaultPromoPlacement && sec.id === "pmbd-promo-banner") {
          return null;
        }
        if (sectionMap[sec.id]) {
          return <div key={sec.id}>{sectionMap[sec.id]}</div>;
        }
        return extraSections?.[sec.id] ? (
          <div key={sec.id}>{extraSections[sec.id]}</div>
        ) : null;
      })}
    </div>
  );
}
