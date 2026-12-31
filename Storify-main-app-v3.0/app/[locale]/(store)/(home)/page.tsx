import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/config/i18n.config";
import { storefrontPageMetadata } from "@/lib/storefront/storefront-metadata";
import { getHomePageRender } from "@/lib/storefront/pages/get-home-page";
import { StoreSections } from "@/components/store/store-sections";
import { PureMartHomeView } from "@/components/pure-mart/pure-mart-home-view";
import {
  loadPureMartHomeData,
  PURE_MART_SECTION_IDS,
} from "@/lib/pure-mart/home-data";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return storefrontPageMetadata(locale, "");
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [homeRender, data] = await Promise.all([
    getHomePageRender(locale as Locale),
    loadPureMartHomeData(),
  ]);

  const extraSections = Object.fromEntries(
    homeRender.sections
      .filter((s) => s.visible !== false && !PURE_MART_SECTION_IDS.has(s.id))
      .map((s) => [
        s.id,
        <StoreSections key={s.id} sections={[s]} ctx={homeRender.ctx} />,
      ]),
  );

  return (
    <PureMartHomeView
      data={data}
      sections={homeRender.sections}
      extraSections={extraSections}
    />
  );
}
