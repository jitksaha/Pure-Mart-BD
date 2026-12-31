"use client";

import { useState } from "react";
import Link from "@/components/language/link";
import { ChevronDown, Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { LocaleCurrencySwitchers } from "./locale-currency-switcher";
import { usePureMartLocale } from "./pure-mart-i18n";
import { useAppSettings } from "@/providers/app-settings-provider";
import { WhatsAppGlyph } from "@/components/ui/brand-glyphs";

const FOOTER_COLUMNS = [
  {
    title: "Information",
    titleBn: "তথ্য",
    links: [
      { label: "About Us", labelBn: "আমাদের সম্পর্কে", href: "/about" },
      { label: "Contact Us", labelBn: "যোগাযোগ করুন", href: "/contact" },
      { label: "Company Information", labelBn: "প্রতিষ্ঠানের তথ্য", href: "/company-information" },
      { label: "All Policies", labelBn: "সকল নীতিমালা", href: "/policy" },
      { label: "Terms & Conditions", labelBn: "শর্তাবলি ও নিয়মাবলি", href: "/p/terms" },
      { label: "Privacy Policy", labelBn: "গোপনীয়তা নীতি", href: "/p/privacy" },
      { label: "Disclaimer Policy", labelBn: "দায়বদ্ধতা নীতি", href: "/p/disclaimer-policy" },
    ],
  },
  {
    title: "Shop By",
    titleBn: "ক্যাটাগরি",
    links: [
      { label: "Oil & Ghee", labelBn: "তেল ও ঘি", href: "/products?category=oil-ghee" },
      { label: "Honey", labelBn: "মধু", href: "/products?category=honey" },
      { label: "Dates", labelBn: "খেজুর", href: "/products?category=dates" },
      { label: "Spices", labelBn: "মসলা", href: "/products?category=spices" },
      { label: "Nuts & Seeds", labelBn: "বাদাম ও বীজ", href: "/products?category=nuts-seeds" },
      { label: "Beverage", labelBn: "পানীয়", href: "/products?category=beverage" },
      { label: "Organic Certified", labelBn: "অর্গানিক সার্টিফাইড", href: "/products?category=organic-certified" },
    ],
  },
  {
    title: "Support",
    titleBn: "সহায়তা",
    links: [
      { label: "Support Center", labelBn: "সহায়তা কেন্দ্র", href: "/contact" },
      { label: "Order Tracking", labelBn: "অর্ডার ট্র্যাকিং", href: "/track-order" },
      { label: "Payment Policy", labelBn: "পেমেন্ট নীতি", href: "/p/payment-policy" },
      { label: "Shipping & Delivery", labelBn: "শিপিং ও ডেলিভারি নীতি", href: "/p/shipping-delivery" },
      { label: "Warranty Policy", labelBn: "ওয়ারেন্টি নীতি", href: "/p/warranty-policy" },
      { label: "FAQ", labelBn: "সাধারণ প্রশ্ন", href: "/faq" },
    ],
  },
  {
    title: "Consumer Policy",
    titleBn: "গ্রাহক নীতিমালা",
    links: [
      { label: "Return & Refund Policy", labelBn: "রিটার্ন ও রিফান্ড নীতি", href: "/p/refund-return" },
      { label: "Exchange & Replacement", labelBn: "পরিবর্তন ও প্রতিস্থাপন নীতি", href: "/p/exchange-replacement" },
      { label: "Cancellation Policy", labelBn: "অর্ডার বাতিল নীতি", href: "/p/cancellation-policy" },
      { label: "Cookie Policy", labelBn: "কুকি নীতি", href: "/p/cookies" },
      { label: "Pre-Order", labelBn: "প্রি-অর্ডার", href: "/pre-order" },
      { label: "Offer Zone", labelBn: "অফার জোন", href: "/collections/offer-zone" },
    ],
  },
];

export function PureMartFooter() {
  const { tr } = usePureMartLocale();
  const { logoUrl, storeName, storeEmail } = useAppSettings();
  const [openCol, setOpenCol] = useState<string | null>(null);
  const activeLogo = logoUrl || "/pure-mart-bd/logo.png";
  const activeStoreName = storeName || "Pure Mart BD";
  const activeEmail =
    storeEmail && storeEmail !== "0rg.puremartbd@gmail.com"
      ? storeEmail
      : "org.puremartbd@gmail.com";
  return (
    <footer className="w-full bg-[var(--pm-surface)] text-[var(--pm-text-muted)]">
      <div className="mx-auto max-w-[1320px] px-4 pb-6 pt-6 md:pb-[72px] md:pt-[32px]">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-8 lg:grid-cols-12">
          {/* Col 1 (4 cols): Brand, contact, social circles, app badges */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-block" aria-label={activeStoreName}>
              <img
                src={activeLogo}
                alt={activeStoreName}
                className="h-[52px] w-auto object-contain"
              />
            </Link>
            <p className="max-w-sm text-[14px] leading-relaxed text-[var(--pm-text-muted)]">
              {tr(
                "Pure Mart BD is an e-commerce platform dedicated to providing safe, pure, and reliable food to every home.",
                "Pure Mart BD প্রতিটি ঘরে নিরাপদ, খাঁটি ও নির্ভরযোগ্য খাদ্য পৌঁছে দিতে প্রতিশ্রুতিবদ্ধ একটি বিশ্বস্ত ই-কমার্স প্ল্যাটফর্ম।"
              )}
            </p>
            <ul className="space-y-2 text-[14px] text-[var(--pm-text)]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                <span>
                  {tr(
                    "Metro Nibas H-09, R-03, Bottola Railgate, Ajampur, Dakshinkhan, Dhaka-1230",
                    "মেট্রো নিবাস H-09, R-03, বটতলা রেলগেট, আজমপুর, দক্ষিণখান, ঢাকা-১২৩০"
                  )}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                <a href="tel:+8801604635555" className="hover:text-[var(--pm-primary)]">
                  {tr("Hotline: 01604635555", "হটলাইন: ০১৬০৪৬৩৫৫৫৫")}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <WhatsAppGlyph className="h-4 w-4 shrink-0 text-[#25A75B]" />
                <a
                  href="https://wa.me/8801350153669"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--pm-primary)]"
                >
                  {tr("WhatsApp: 01350153669", "হোয়াটসঅ্যাপ: ০১৩৫০১৫৩৬৬৯")}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                <a
                  href={`mailto:${activeEmail}`}
                  className="hover:text-[var(--pm-primary)]"
                >
                  {activeEmail}
                </a>
              </li>
            </ul>

            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://www.facebook.com/PUREMARTBDPL"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--pm-bg)] text-[#1877F2] transition-colors duration-200 hover:bg-[#1877F2] hover:text-white"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://www.instagram.com/puremartbd"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--pm-bg)] text-[#E4405F] transition-colors duration-200 hover:bg-[#E4405F] hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://wa.me/8801350153669"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--pm-bg)] text-[#25A75B] transition-colors duration-200 hover:bg-[#25A75B] hover:text-white"
              >
                <WhatsAppGlyph className="h-4 w-4" />
              </a>
            </div>

            <div className="pt-2">
              <p className="mb-2 text-[13px] font-semibold text-[var(--pm-text)]">
                {tr("Download App on Mobile :", "মোবাইল অ্যাপ ডাউনলোড করুন :")}
              </p>
              <div className="flex items-center gap-2.5">
                <Link
                  href="/download"
                  aria-label="Get it on Google Play"
                  className="inline-block"
                >
                  <img
                    src="https://ghorerbazar.com/assets/images/google-play.svg"
                    alt="Google Play"
                    className="h-[38px] w-[129px] object-contain"
                  />
                </Link>
                <Link
                  href="/download"
                  aria-label="Download on the App Store"
                  className="inline-block"
                >
                  <img
                    src="https://ghorerbazar.com/assets/images/app-store.svg"
                    alt="App Store"
                    className="h-[38px] w-[113px] object-contain"
                  />
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile compact collapsible accordion (md:hidden) */}
          <div className="divide-y divide-[var(--pm-border)] border-y border-[var(--pm-border)] md:hidden">
            {FOOTER_COLUMNS.map((col) => {
              const isOpen = openCol === col.title;
              return (
                <div key={col.title} className="py-2.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenCol((prev) => (prev === col.title ? null : col.title))
                    }
                    className="flex w-full items-center justify-between py-1 text-left text-[14px] font-semibold text-[var(--pm-text)]"
                  >
                    <span>{tr(col.title, col.titleBn)}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[var(--pm-text-muted)] transition-transform duration-150 motion-reduce:transition-none ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 pb-1 text-[13px]">
                      {col.links.map((link) => (
                        <li key={link.label}>
                          <Link
                            href={link.href}
                            className="block truncate text-[var(--pm-text-muted)] hover:text-[var(--pm-primary)]"
                          >
                            {tr(link.label, link.labelBn)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet Cols 2–5 (2 cols each) */}
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="hidden md:block lg:col-span-2">
              <h4 className="mb-4 text-[15px] font-semibold text-[var(--pm-text)]">
                {tr(col.title, col.titleBn)}
              </h4>
              <ul className="space-y-2.5 text-[14px]">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[var(--pm-text-muted)] transition-colors duration-200 hover:text-[var(--pm-primary)]"
                    >
                      {tr(link.label, link.labelBn)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar: Copyright + Language/Currency + Pay With SSLCommerz strip */}
      <div className="border-t border-[var(--pm-border)] bg-[var(--pm-surface)]">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-3 md:flex-row md:gap-4 md:py-4">
          <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start md:gap-4">
            <p className="text-[12px] text-[var(--pm-text-muted)] md:text-[13px]">
              {tr("Copyright © 2026 Pure Mart BD", "কপিরাইট © ২০২৬ Pure Mart BD")}
            </p>
            <LocaleCurrencySwitchers dropDirection="up" align="left" />
          </div>
          <div className="flex items-center justify-center md:max-w-[50%] md:justify-end">
            <img
              src="https://cdn.ghorerbazar.com/company_logo/faysy1756641916.png"
              alt="Pay With Visa, Mastercard, bKash, Nagad, Rocket, Verified by SSLCommerz"
              className="h-auto max-h-[52px] w-auto object-contain md:max-h-[84px]"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
