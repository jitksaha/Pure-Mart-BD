import { getStorefrontProducts } from "@/lib/products/storefront-products";
import type { PureMartHomeData } from "@/components/pure-mart/pure-mart-home-view";
import type { PureMartProductItem } from "@/components/pure-mart/pure-mart-product-card";

export const PURE_MART_SECTION_IDS = new Set([
  "pmbd-hero",
  "pmbd-categories",
  "pmbd-top-selling",
  "pmbd-brands",
  "pmbd-collections",
  "pmbd-promo-banner",
  "pmbd-testimonials",
]);

type RawProduct = {
  _id: unknown;
  name?: string;
  title?: string;
  slug?: string;
  price?: number;
  comparePrice?: number;
  images?: string[];
  tags?: string[];
  vendorId?: unknown;
  productType?: string;
};

function toCardItem(p: RawProduct): PureMartProductItem {
  return {
    _id: String(p._id),
    name: p.name || p.title || "Product",
    slug: p.slug || String(p._id),
    price: Number(p.price ?? 0),
    comparePrice: p.comparePrice ? Number(p.comparePrice) : undefined,
    image: p.images?.[0] || "/pure-mart-bd/products/sundarban-honey-1kg.svg",
    tags: Array.isArray(p.tags) ? p.tags : [],
    vendorId: p.vendorId ? String(p.vendorId) : "",
  };
}

export async function loadPureMartHomeData(): Promise<PureMartHomeData> {
  const [topRes, honeyRes, comboRes, datesRes, cookingRes, organicRes, allRes] =
    await Promise.all([
      getStorefrontProducts<RawProduct>({ collection: "top-selling", limit: 4 }),
      getStorefrontProducts<RawProduct>({ category: "honey", limit: 10 }),
      getStorefrontProducts<RawProduct>({
        collection: "exclusive-combo-deals",
        limit: 8,
      }),
      getStorefrontProducts<RawProduct>({ category: "dates", limit: 10 }),
      getStorefrontProducts<RawProduct>({
        collection: "cooking-essentials",
        limit: 10,
      }),
      getStorefrontProducts<RawProduct>({
        category: "organic-certified",
        limit: 10,
      }),
      getStorefrontProducts<RawProduct>({ limit: 20 }),
    ]);

  return {
    topSelling: topRes.data.map(toCardItem),
    honey: honeyRes.data.map(toCardItem),
    combos: comboRes.data.map(toCardItem),
    dates: datesRes.data.map(toCardItem),
    cooking: cookingRes.data.map(toCardItem),
    organic: organicRes.data.map(toCardItem),
    justForYou: allRes.data.map(toCardItem),
  };
}
