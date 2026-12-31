import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AppDownloadView } from "@/components/pure-mart/app-download-view";

interface DownloadAppPageProps {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: "Download Pure Mart App | Pure Mart BD",
  description:
    "Download the Pure Mart BD mobile app for iOS and Android. Scan the QR code or get it on the App Store and Google Play.",
};

export default async function DownloadAppPage({ params }: DownloadAppPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AppDownloadView />;
}
