import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import Link from "@/components/language/link";
import { ChevronRight } from "lucide-react";

interface StoriesPageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: "Pure Mart BD Stories | Pure Mart BD",
  description:
    "Discover the story behind Pure Mart BD — our commitment to pure, organic, chemical-free food sourced directly from trusted regions of Bangladesh.",
};

export default async function StoriesPage({ params }: StoriesPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className="w-full bg-[var(--pm-bg)] text-[var(--pm-text)]">
      {/* Full-width centered title banner */}
      <div className="flex h-[150px] w-full items-center justify-center bg-[#f1f3f5] px-4 sm:h-[180px]">
        <h1 className="text-center text-[26px] font-bold text-[var(--pm-text)] sm:text-[32px]">
          Pure Mart BD Stories
        </h1>
      </div>

      {/* Left-aligned Breadcrumb bar */}
      <nav
        aria-label="Breadcrumb"
        className="w-full border-b border-[var(--pm-border)] bg-[var(--pm-surface)]"
      >
        <div className="mx-auto flex h-[54px] max-w-[1320px] items-center gap-1.5 px-4 text-[13px] text-[var(--pm-text-muted)]">
          <Link href="/" className="hover:text-[var(--pm-primary)]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[var(--pm-text)]">
            Pure Mart BD Stories
          </span>
        </div>
      </nav>

      {/* Main Story Content */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 sm:py-14">
        <div className="space-y-6 text-justify text-[16px] leading-[1.85] text-[var(--pm-text)] sm:text-[17px]">
          <p>
            Pure Mart BD is Bangladesh&apos;s trusted home for pure, organic,
            and wholesome food. We are committed to bringing nature&apos;s best
            straight to your dining table, focusing on products that are safe,
            natural, and full of authentic flavor.
          </p>
          <p>
            Founded with a vision to restore trust in everyday groceries, Pure
            Mart BD began its journey to offer chemical-free, unadulterated food
            products across Bangladesh. Recognizing growing concerns over food
            safety and artificial additives, we partner directly with regional
            farmers, Sundarbans honey collectors, Jashore gachhis, and
            traditional oil mills to preserve traditional methods and purity at
            every step.
          </p>
          <p>
            From raw Sundarban honey and winter Khejuri Patali Gurr to
            cold-pressed mustard oil, pure deshi ghee, and lab-tested spices,
            every batch is carefully inspected and hygienically packed so your
            family receives the same quality we choose for our own homes.
          </p>
        </div>
      </section>
    </div>
  );
}
