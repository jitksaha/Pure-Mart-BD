import "server-only";
import { Category } from "@/models/category.model";
import { connectDB } from "@/lib/db";

export interface MegaMenuSubItem {
  id: string;
  title: string;
  href: string;
}

export interface MegaMenuItem {
  id: string;
  title: string;
  href: string;
  image?: string;
  badge?: string;
  visible: boolean;
  children: MegaMenuSubItem[];
}

export interface MegaMenuConfig {
  enabled: boolean;
  buttonLabel: string;
  autoSyncCategories: boolean;
  showCategoryIcons: boolean;
  promoTitle: string;
  promoSubtitle: string;
  promoCtaLabel: string;
  promoHref: string;
  items: MegaMenuItem[];
}

export const DEFAULT_MEGA_MENU_CONFIG: MegaMenuConfig = {
  enabled: true,
  buttonLabel: "All Categories",
  autoSyncCategories: true,
  showCategoryIcons: true,
  promoTitle: "Pure Mart BD Organics",
  promoSubtitle: "100% Pure & Lab-Tested Food Essentials",
  promoCtaLabel: "Explore Offers",
  promoHref: "/collections/offer-zone",
  items: [],
};

export function normalizeMegaMenuConfig(raw: unknown): MegaMenuConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_MEGA_MENU_CONFIG, items: [] };
  }
  const obj = raw as Record<string, unknown>;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items: MegaMenuItem[] = rawItems
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
    .map((it, idx) => {
      const rawChildren = Array.isArray(it.children) ? it.children : [];
      const children: MegaMenuSubItem[] = rawChildren
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
        .map((c, cIdx) => ({
          id: typeof c.id === "string" && c.id ? c.id : `sub-${idx}-${cIdx}`,
          title: typeof c.title === "string" ? c.title.trim() : "",
          href: typeof c.href === "string" && c.href.trim() ? c.href.trim() : "/products",
        }))
        .filter((c) => c.title.length > 0);

      return {
        id: typeof it.id === "string" && it.id ? it.id : `cat-${idx}`,
        title: typeof it.title === "string" ? it.title.trim() : "",
        href: typeof it.href === "string" && it.href.trim() ? it.href.trim() : "/products",
        image: typeof it.image === "string" && it.image.trim() ? it.image.trim() : undefined,
        badge: typeof it.badge === "string" && it.badge.trim() ? it.badge.trim() : undefined,
        visible: typeof it.visible === "boolean" ? it.visible : true,
        children,
      };
    })
    .filter((it) => it.title.length > 0);

  return {
    enabled: typeof obj.enabled === "boolean" ? obj.enabled : DEFAULT_MEGA_MENU_CONFIG.enabled,
    buttonLabel:
      typeof obj.buttonLabel === "string" && obj.buttonLabel.trim()
        ? obj.buttonLabel.trim()
        : DEFAULT_MEGA_MENU_CONFIG.buttonLabel,
    autoSyncCategories:
      typeof obj.autoSyncCategories === "boolean"
        ? obj.autoSyncCategories
        : DEFAULT_MEGA_MENU_CONFIG.autoSyncCategories,
    showCategoryIcons:
      typeof obj.showCategoryIcons === "boolean"
        ? obj.showCategoryIcons
        : DEFAULT_MEGA_MENU_CONFIG.showCategoryIcons,
    promoTitle:
      typeof obj.promoTitle === "string" && obj.promoTitle.trim()
        ? obj.promoTitle.trim()
        : DEFAULT_MEGA_MENU_CONFIG.promoTitle,
    promoSubtitle:
      typeof obj.promoSubtitle === "string" && obj.promoSubtitle.trim()
        ? obj.promoSubtitle.trim()
        : DEFAULT_MEGA_MENU_CONFIG.promoSubtitle,
    promoCtaLabel:
      typeof obj.promoCtaLabel === "string" && obj.promoCtaLabel.trim()
        ? obj.promoCtaLabel.trim()
        : DEFAULT_MEGA_MENU_CONFIG.promoCtaLabel,
    promoHref:
      typeof obj.promoHref === "string" && obj.promoHref.trim()
        ? obj.promoHref.trim()
        : DEFAULT_MEGA_MENU_CONFIG.promoHref,
    items,
  };
}

interface RawCategoryDoc {
  _id: unknown;
  name: string;
  slug: string;
  image?: string;
  parentId?: unknown;
  order?: number;
}

export async function buildLiveCategoryMegaItems(): Promise<MegaMenuItem[]> {
  await connectDB();
  const docs = (await Category.find({ isActive: true })
    .select("name slug image parentId order")
    .sort({ order: 1, name: 1 })
    .lean()) as unknown as RawCategoryDoc[];

  const byId = new Map<string, MegaMenuItem>();
  const childrenByParent = new Map<string, MegaMenuSubItem[]>();

  for (const doc of docs) {
    if (!doc.parentId) {
      const id = String(doc._id);
      byId.set(id, {
        id,
        title: doc.name,
        href: `/products?category=${doc.slug}`,
        image: doc.image || undefined,
        visible: true,
        children: [],
      });
    }
  }

  for (const doc of docs) {
    if (doc.parentId) {
      const pId = String(doc.parentId);
      const list = childrenByParent.get(pId) || [];
      list.push({
        id: String(doc._id),
        title: doc.name,
        href: `/products?category=${doc.slug}`,
      });
      childrenByParent.set(pId, list);
    }
  }

  const result: MegaMenuItem[] = [];
  for (const [id, item] of byId.entries()) {
    item.children = childrenByParent.get(id) || [];
    result.push(item);
  }
  return result;
}

export function mergeMegaMenuWithLiveCategories(
  config: MegaMenuConfig,
  liveItems: MegaMenuItem[],
): MegaMenuConfig {
  if (config.items.length === 0) {
    return {
      ...config,
      items: liveItems,
    };
  }

  if (!config.autoSyncCategories) {
    return {
      ...config,
      items: config.items.filter((it) => it.visible),
    };
  }

  const existingHrefs = new Set(
    config.items.map((it) => it.href.toLowerCase()),
  );
  const existingTitles = new Set(
    config.items.map((it) => it.title.toLowerCase()),
  );

  const appended = liveItems.filter(
    (live) =>
      !existingHrefs.has(live.href.toLowerCase()) &&
      !existingTitles.has(live.title.toLowerCase()),
  );

  return {
    ...config,
    items: [...config.items.filter((it) => it.visible), ...appended],
  };
}
