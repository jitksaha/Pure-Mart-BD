import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import Link from "@/components/language/link";
import { ChevronRight, Facebook, Mail, MapPin, Phone } from "lucide-react";
import { WhatsAppGlyph } from "@/components/ui/brand-glyphs";
import { getStorefrontSettings } from "@/lib/storefront/storefront-settings";

interface CompanyInfoPageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: "Company Information | Pure Mart BD",
  description:
    "Official company information, store address, hotline, and WhatsApp contact details for Pure Mart BD.",
};

export default async function CompanyInformationPage({
  params,
}: CompanyInfoPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const storefront = await getStorefrontSettings();
  const activeEmail = storefront.storeEmail || "0rg.puremartbd@gmail.com";
  const activeAddress =
    storefront.storeAddress ||
    "Metro Nibas H-09, R-03, Bottola Railgate, Ajampur, Dakshinkhan, Dhaka-1230";
  const activePhone = storefront.storePhone || "01604635555";

  return (
    <div className="w-full bg-[var(--pm-bg)] text-[var(--pm-text)]">
      {/* Full-width centered title banner */}
      <div className="flex h-[150px] w-full items-center justify-center bg-[#f1f3f5] px-4 sm:h-[180px]">
        <h1 className="text-center text-[26px] font-bold text-[var(--pm-text)] sm:text-[32px]">
          Company Information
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
            Company Information
          </span>
        </div>
      </nav>

      {/* Main Content */}
      <section className="mx-auto max-w-[1320px] px-4 py-10 sm:py-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 text-[15px] leading-relaxed text-[var(--pm-text)] lg:col-span-7">
            <h2 className="text-[22px] font-bold text-[var(--pm-text)]">
              Pure Mart BD
            </h2>
            <p className="text-[var(--pm-text-muted)]">
              Pure Mart BD is an e-commerce platform dedicated to providing safe,
              pure, and reliable food to every home across Bangladesh. We source
              natural honey, cold-pressed oils, winter date jaggery, pure ghee,
              and organic pantry staples directly from trusted producers.
            </p>
            <div className="rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5 space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pm-primary)]" />
                <div>
                  <p className="text-[13px] font-semibold text-[var(--pm-text-muted)]">
                    Office &amp; Warehouse Address
                  </p>
                  <p className="text-[15px] font-medium text-[var(--pm-text)]">
                    {activeAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pm-primary)]" />
                <div>
                  <p className="text-[13px] font-semibold text-[var(--pm-text-muted)]">
                    Hotline
                  </p>
                  <a
                    href={`tel:${activePhone.replace(/[^\d+]/g, "")}`}
                    className="text-[15px] font-medium text-[var(--pm-primary)] hover:underline"
                  >
                    {activePhone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <WhatsAppGlyph className="mt-0.5 h-5 w-5 shrink-0 text-[#25A75B]" />
                <div>
                  <p className="text-[13px] font-semibold text-[var(--pm-text-muted)]">
                    WhatsApp Support
                  </p>
                  <a
                    href="https://wa.me/8801350153669"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[15px] font-medium text-[#25A75B] hover:underline"
                  >
                    01350153669
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pm-primary)]" />
                <div>
                  <p className="text-[13px] font-semibold text-[var(--pm-text-muted)]">
                    Email
                  </p>
                  <a
                    href={`mailto:${activeEmail}`}
                    className="text-[15px] font-medium text-[var(--pm-primary)] hover:underline"
                  >
                    {activeEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-6 space-y-4">
              <h3 className="text-[18px] font-bold text-[var(--pm-text)]">
                Connect With Us
              </h3>
              <p className="text-[14px] text-[var(--pm-text-muted)]">
                Follow our official Facebook page or message us directly on
                WhatsApp for product inquiries, bulk orders, and delivery
                support.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://www.facebook.com/PUREMARTBDPL"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[8px] bg-[#1877F2] px-4 py-2.5 text-[14px] font-semibold text-white hover:opacity-90"
                >
                  <Facebook className="h-4 w-4" />
                  <span>Facebook Page</span>
                </a>
                <a
                  href="https://wa.me/8801350153669"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[8px] bg-[#25A75B] px-4 py-2.5 text-[14px] font-semibold text-white hover:opacity-90"
                >
                  <WhatsAppGlyph className="h-4 w-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
