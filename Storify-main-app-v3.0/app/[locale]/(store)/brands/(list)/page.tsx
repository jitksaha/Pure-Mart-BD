import { setRequestLocale, getTranslations } from "next-intl/server";
import { BrandsPageClient } from "@/components/store/brands-page-client";
import { getStorefrontBrands } from "@/lib/brands/storefront-brands";

interface PageProps {
  params: Promise<{ locale: string }>;
}

const PAGE_SIZE = 24;

async function getInitialBrands() {
  try {
    return await getStorefrontBrands({ limit: PAGE_SIZE });
  } catch (error) {
    console.error("Failed to load storefront brands:", error);
    return {
      brands: [],
      pagination: {
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    };
  }
}

export default async function BrandsPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, { brands, pagination }] = await Promise.all([
    getTranslations({ locale }),
    getInitialBrands(),
  ]);

  return (
    <div className="w-full bg-[var(--pm-bg)] text-[var(--pm-text)]">
      {/* Full-Width Hero Banner */}
      <div className="w-full overflow-hidden">
        <img
          src="/pure-mart-bd/banners/promo-puremart.jpg"
          alt="Pure Mart BD Brands"
          className="h-[140px] w-full object-cover sm:h-[210px] lg:h-[267px]"
        />
      </div>

      {/* Centered Brand Title & Intro Copy */}
      <section className="mx-auto max-w-[1320px] px-4 pt-6 md:pt-8">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[20px] font-bold text-[var(--pm-text)] md:text-[24px]">
            {t("nav.brands")}
          </h1>
          <span
            aria-hidden="true"
            className="mt-2 h-[3px] w-[50px] rounded-full bg-[var(--pm-primary)]"
          />
        </div>

        <p className="mt-4 text-[14px] leading-relaxed text-[var(--pm-text)] md:text-[16px]">
          We believe that good food does more than satisfy hunger—it creates
          moments, builds trust, and brings families closer. Every brand under
          our name is crafted with care, integrity, and a deep commitment to
          quality. From carefully sourcing ingredients to thoughtful packaging,
          we ensure that every product meets the standards we would choose for
          our own families. With us, every meal becomes a promise of taste,
          safety, and trust—shared from our heart to your table.
        </p>
      </section>

      {/* Popular Brands 6-Col Desktop / 3-Col Mobile Logo Grid */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 md:py-14">
        <div className="mb-7 flex flex-col items-center text-center">
          <h2 className="text-[20px] font-bold text-[var(--pm-text)] md:text-[24px]">
            Popular Brands
          </h2>
          <span
            aria-hidden="true"
            className="mt-2 h-[3px] w-[50px] rounded-full bg-[var(--pm-primary)]"
          />
        </div>

        <BrandsPageClient
          initialBrands={brands}
          initialPagination={pagination}
        />
      </section>
    </div>
  );
}
