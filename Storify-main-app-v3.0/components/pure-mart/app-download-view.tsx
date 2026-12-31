"use client";

import Link from "@/components/language/link";
import {
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
} from "lucide-react";
import { PureMartQrCode } from "./pure-mart-qr-code";

const APP_FEATURES = [
  {
    icon: Sparkles,
    title: "Exclusive App Offers",
    description:
      "Get early access to flash deals, seasonal honey & ghee harvests, and app-only vouchers.",
  },
  {
    icon: Truck,
    title: "Live Order Tracking",
    description:
      "Track your Pure Mart BD delivery in real time from our warehouse right to your doorstep.",
  },
  {
    icon: ShieldCheck,
    title: "100% Pure & Certified",
    description:
      "Browse lab-tested organic groceries, cold-pressed oils, and farm-fresh essentials.",
  },
];

export function AppDownloadView() {
  return (
    <div className="w-full bg-[var(--pm-bg)] pb-16 text-[var(--pm-text)]">
      <div className="mx-auto max-w-[1320px] px-4 pt-6">
        {/* Breadcrumb */}
        <div className="mb-8 text-center">
          <h1 className="text-[28px] font-bold text-[var(--pm-text)]">
            Download Pure Mart App
          </h1>
          <div className="mt-1 flex items-center justify-center gap-1.5 text-[13px] text-[var(--pm-text-muted)]">
            <Link href="/" className="hover:text-[var(--pm-primary)]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[var(--pm-primary)]">
              Download App
            </span>
          </div>
        </div>

        {/* Main Hero Card */}
        <div className="mx-auto max-w-[960px] rounded-[16px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-6 shadow-sm sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            {/* Left Copy & Store Buttons */}
            <div className="space-y-5 md:col-span-7">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--pm-border)] bg-[var(--pm-bg)] px-3.5 py-1.5">
                <img
                  src="/pure-mart-bd/app-icon.png"
                  alt="Pure Mart App"
                  className="h-5 w-5 rounded object-contain"
                />
                <span className="text-[13px] font-semibold text-[var(--pm-primary)]">
                  Pure Mart BD Mobile App
                </span>
              </div>

              <h2 className="text-[26px] font-bold leading-tight text-[var(--pm-text)] sm:text-[32px]">
                Safe, pure &amp; organic groceries in your pocket
              </h2>

              <p className="text-[15px] leading-relaxed text-[var(--pm-text-muted)]">
                Order Sundarban honey, cold-pressed mustard oil, deshi ghee, and
                daily essentials in seconds with Cash on Delivery, bKash, and
                instant order updates.
              </p>

              <ul className="space-y-2 text-[14px] text-[var(--pm-text)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                  <span>Fast 64-district delivery across Bangladesh</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pm-primary)]" />
                  <span>Saved addresses &amp; 1-tap reorder</span>
                </li>
              </ul>

              {/* Store Download Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="https://apps.apple.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[48px] items-center gap-2.5 whitespace-nowrap rounded-[10px] bg-[#111827] px-5 text-white transition-opacity hover:opacity-90"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0 fill-current"
                    aria-hidden="true"
                  >
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94.99-3.07-.96.04-2.12.64-2.81 1.45-.61.71-1.15 1.86-1 2.97 1.07.08 2.15-.54 2.82-1.35z" />
                  </svg>
                  <span className="leading-none text-left">
                    <span className="block text-[10px] font-normal opacity-80">
                      Download on the
                    </span>
                    <span className="mt-0.5 block text-[14px] font-semibold">
                      App Store
                    </span>
                  </span>
                </a>

                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[48px] items-center gap-2.5 whitespace-nowrap rounded-[10px] bg-[#111827] px-5 text-white transition-opacity hover:opacity-90"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#34A853"
                      d="M3.6 2.4l10.2 9.6-10.2 9.6c-.4-.4-.6-.9-.6-1.5V3.9c0-.6.2-1.1.6-1.5z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M17.3 8.5l-3.5 3.5 3.5 3.5 3.1-1.8c.9-.5.9-1.9 0-2.4l-3.1-2.8z"
                    />
                    <path
                      fill="#4285F4"
                      d="M3.6 21.6L13.8 12l3.5 3.5-12.1 6.8c-.6.3-1.2.1-1.6-.7z"
                    />
                    <path
                      fill="#EA4335"
                      d="M17.3 8.5L5.2 1.7c-.6-.3-1.2-.1-1.6.7L13.8 12l3.5-3.5z"
                    />
                  </svg>
                  <span className="leading-none text-left">
                    <span className="block text-[10px] font-normal opacity-80">
                      GET IT ON
                    </span>
                    <span className="mt-0.5 block text-[14px] font-semibold">
                      Google Play
                    </span>
                  </span>
                </a>
              </div>
            </div>

            {/* Right QR Code Card */}
            <div className="flex flex-col items-center justify-center rounded-[14px] border border-[var(--pm-border)] bg-[var(--pm-bg)] p-6 text-center md:col-span-5">
              <PureMartQrCode
                url="https://puremartbd.com/download"
                size={184}
              />
              <div className="mt-4 flex items-center gap-1.5 text-[14px] font-semibold text-[var(--pm-text)]">
                <Smartphone className="h-4 w-4 text-[var(--pm-primary)]" />
                <span>Scan with your phone</span>
              </div>
              <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed text-[var(--pm-text-muted)]">
                Point your phone camera at the QR code to open this download page
                instantly.
              </p>
            </div>
          </div>
        </div>

        {/* Highlights Grid */}
        <div className="mx-auto mt-8 grid max-w-[960px] grid-cols-1 gap-4 md:grid-cols-3">
          {APP_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-[12px] border border-[var(--pm-border)] bg-[var(--pm-surface)] p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--pm-primary)]/10 text-[var(--pm-primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 text-[15px] font-semibold text-[var(--pm-text)]">
                  {feat.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--pm-text-muted)]">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
