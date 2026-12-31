import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "@/components/language/link";
import { StoreBreadcrumb } from "@/components/store/store-breadcrumb";
import { ReturnPolicyPageView } from "@/components/store/return-policy-page-view";
import { getLocaleRouting } from "@/lib/i18n/locale-routing";
import {
  getPolicyCatalog,
  resolvePolicySubPage,
} from "@/lib/storefront/policy-pages";
import { sanitizeHtml } from "@/lib/sanitize";
import { getStorefrontSettings } from "@/lib/storefront/storefront-settings";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const settings = await getStorefrontSettings();
  const resolved = resolvePolicySubPage(slug, settings);
  if (!resolved) {
    return { title: "Policy Not Found" };
  }
  return {
    title: resolved.title,
    description: resolved.description,
  };
}

export default async function PolicySubPage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const { storeDefault } = await getLocaleRouting();

  const settings = await getStorefrontSettings();
  const resolved = resolvePolicySubPage(slug, settings);
  if (!resolved) {
    notFound();
  }

  const catalog = getPolicyCatalog(settings);

  if (resolved.kind === "returns") {
    return (
      <div>
        <div className="container mx-auto max-w-6xl px-4 pt-6">
          <Link
            href="/policy"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Policies</span>
          </Link>
        </div>
        <ReturnPolicyPageView
          locale={locale}
          storeDefault={storeDefault}
          page={settings.contentPages.returns}
          storeName={settings.storeName}
          windowDays={settings.returnWindowDays}
          supportEmail={settings.storeEmail}
          supportPhone={settings.storePhone}
        />
      </div>
    );
  }

  return (
    <section className="py-8 md:py-12">
      <div className="container mx-auto max-w-6xl px-4">
        <StoreBreadcrumb
          locale={locale}
          storeDefault={storeDefault}
          items={[
            { label: "Policies", href: "/policy" },
            { label: resolved.title },
          ]}
        />

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          {/* Clean left sidebar navigation on desktop; compact back-link on mobile */}
          <aside className="lg:sticky lg:top-24">
            <Link
              href="/policy"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:border-primary/50 hover:text-primary lg:w-full lg:justify-between"
            >
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                <span>All Policies</span>
              </span>
            </Link>

            <nav
              aria-label="Store policies"
              className="mt-3 hidden rounded-xl border border-border/70 bg-card p-2 lg:block"
            >
              <ul className="space-y-1">
                {catalog.map((item) => {
                  const active = item.slug === resolved.slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={`/p/${item.slug}`}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                          active
                            ? "bg-primary font-medium text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        <span className="line-clamp-2 leading-snug">
                          {item.title}
                        </span>
                        {active ? (
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          <article className="min-w-0 rounded-2xl border border-border/70 bg-card/95 p-6 shadow-xs md:p-10">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              {resolved.title}
            </h1>
            <div
              className="rich-text-content article-body mt-6 max-w-none text-[15px] leading-7 text-muted-foreground [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:border-border/50 [&_h2]:pb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_p]:mb-4 [&_p]:leading-7 [&_ul]:my-3 [&_ul]:space-y-1.5 [&_ol]:my-3 [&_ol]:space-y-1.5 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(resolved.content) }}
            />
          </article>
        </div>
      </div>
    </section>
  );
}
