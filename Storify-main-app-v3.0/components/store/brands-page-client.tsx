"use client";

import Link from "@/components/language/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, PackageSearch } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplyOnChange } from "@/hooks/use-apply-on-change";

type StoreBrand = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  productCount?: number;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

interface BrandsPageClientProps {
  initialBrands: StoreBrand[];
  initialPagination: Pagination;
}

const PAGE_SIZE = 24;

export function BrandsPageClient({
  initialBrands,
  initialPagination,
}: BrandsPageClientProps) {
  const [brands, setBrands] = useState(initialBrands);
  const [page, setPage] = useState(initialPagination.page || 1);
  const [hasNext, setHasNext] = useState(initialPagination.hasNext);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useApplyOnChange(
    [initialBrands, initialPagination.page, initialPagination.hasNext, brands],
    () => {
      const firstPageUnchanged =
        brands.length >= initialBrands.length &&
        initialBrands.every((next, index) => {
          const current = brands[index];
          return (
            current._id === next._id &&
            current.name === next.name &&
            current.logo === next.logo &&
            current.productCount === next.productCount
          );
        });
      if (firstPageUnchanged) return;

      setBrands(initialBrands);
      setPage(initialPagination.page || 1);
      setHasNext(initialPagination.hasNext);
    }
  );

  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasNext) return;

    setIsLoadingMore(true);
    setHasLoadError(false);

    try {
      const nextPage = page + 1;
      const response = await fetch(
        `/api/brands/public?flat=true&page=${nextPage}&limit=${PAGE_SIZE}`
      );
      const result = await response.json();
      const nextBrands = Array.isArray(result?.data?.data)
        ? (result.data.data as StoreBrand[])
        : [];
      const pagination = result?.data?.pagination as Pagination | undefined;

      setBrands((current) => {
        const seen = new Set(current.map((brand) => brand._id));
        const additions = nextBrands.filter((brand) => !seen.has(brand._id));
        return [...current, ...additions];
      });
      setPage(pagination?.page ?? nextPage);
      setHasNext(Boolean(pagination?.hasNext));
    } catch {
      setHasLoadError(true);
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasNext, isLoadingMore, page]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNext) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "420px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNext, loadMore]);

  if (brands.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-6 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-[8px] bg-[var(--pm-bg)]">
          <PackageSearch className="h-6 w-6 text-[var(--pm-text-muted)]" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-[var(--pm-text)]">
          No brands yet
        </h3>
        <p className="mt-1 max-w-sm text-sm text-[var(--pm-text-muted)]">
          Brands will appear here when they are published.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-6">
        {brands.map((brand) => (
          <Link
            key={brand._id}
            href={`/brands/${encodeURIComponent(brand.slug)}`}
            aria-label={brand.name}
            title={brand.name}
            className="flex items-center justify-center rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3 shadow-[0_2px_2px_0_rgba(44,44,84,0.08)] transition-shadow duration-200 hover:shadow-md"
          >
            {brand.logo ? (
              <img
                src={brand.logo}
                alt={brand.name}
                loading="lazy"
                className="h-[40px] w-full object-contain md:h-[48px]"
              />
            ) : (
              <span className="flex h-[40px] items-center justify-center truncate text-center text-sm font-semibold text-[var(--pm-text)] md:h-[48px]">
                {brand.name}
              </span>
            )}
          </Link>
        ))}
      </div>

      <div ref={sentinelRef} className="h-6" aria-hidden="true" />

      {isLoadingMore ? (
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-3"
            >
              <Skeleton className="h-[40px] w-full md:h-[48px]" />
            </div>
          ))}
        </div>
      ) : null}

      {hasLoadError ? (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--pm-border)] bg-[var(--pm-surface)] px-4 py-2 text-sm font-medium text-[var(--pm-text)] hover:border-[var(--pm-primary)]"
          >
            {isLoadingMore ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            <span>Retry loading more brands</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
