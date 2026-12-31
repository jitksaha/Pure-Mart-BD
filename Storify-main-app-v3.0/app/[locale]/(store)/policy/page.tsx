import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  Cookie,
  FileText,
  RotateCcw,
  ShieldCheck,
  Truck,
  Accessibility,
} from "lucide-react";
import Link from "@/components/language/link";
import { StoreBreadcrumb } from "@/components/store/store-breadcrumb";
import { getLocaleRouting } from "@/lib/i18n/locale-routing";
import { getPolicyCatalog } from "@/lib/storefront/policy-pages";
import { getStorefrontSettings } from "@/lib/storefront/storefront-settings";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const { storeName } = await getStorefrontSettings();
  return {
    title: "Store Policies",
    description: `Browse all legal, privacy, shipping, return, and store policies for ${storeName}.`,
  };
}

function policyIcon(slug: string) {
  switch (slug) {
    case "privacy":
      return ShieldCheck;
    case "refund-return":
      return RotateCcw;
    case "shipping-delivery":
      return Truck;
    case "cookies":
      return Cookie;
    case "accessibility":
      return Accessibility;
    default:
      return FileText;
  }
}

export default async function PolicyHubPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { storeDefault } = await getLocaleRouting();

  const settings = await getStorefrontSettings();
  const policies = getPolicyCatalog(settings);

  return (
    <section className="py-10 md:py-14">
      <div className="container mx-auto max-w-5xl px-4">
        <StoreBreadcrumb
          locale={locale}
          storeDefault={storeDefault}
          items={[{ label: "Policies" }]}
        />

        <div className="mt-6 space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Store policies
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Find all legal agreements, privacy commitments, shipping guidelines,
            and return policies for {settings.storeName} in one place.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {policies.map((policy) => {
            const Icon = policyIcon(policy.slug);
            return (
              <Link
                key={policy.slug}
                href={`/p/${policy.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-accent/30"
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-foreground group-hover:text-primary">
                      {policy.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {policy.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-sm font-medium text-primary">
                  <span>Read policy</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
