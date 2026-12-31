import { NextResponse } from "next/server";
import * as z from "zod";
import { withApi } from "@/lib/api/handler";
import { Settings, getSettingsLean } from "@/models/settings.model";
import {
  buildLiveCategoryMegaItems,
  normalizeMegaMenuConfig,
} from "@/lib/mega-menu";
import { revalidateAllStorefrontContent } from "@/lib/cache-invalidation";

const SubItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(100),
  href: z.string().trim().min(1).max(300),
});

const MegaItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(100),
  href: z.string().trim().min(1).max(300),
  image: z.string().trim().max(500).optional(),
  badge: z.string().trim().max(40).optional(),
  visible: z.boolean().default(true),
  children: z.array(SubItemSchema).max(50).default([]),
});

const MegaMenuPayloadSchema = z.object({
  enabled: z.boolean(),
  buttonLabel: z.string().trim().min(1).max(40),
  autoSyncCategories: z.boolean(),
  showCategoryIcons: z.boolean(),
  promoTitle: z.string().trim().max(120),
  promoSubtitle: z.string().trim().max(200),
  promoCtaLabel: z.string().trim().max(60),
  promoHref: z.string().trim().max(300),
  items: z.array(MegaItemSchema).max(100),
});

export const GET = withApi(
  { auth: "admin" },
  async () => {
    const [settings, liveItems] = await Promise.all([
      getSettingsLean(),
      buildLiveCategoryMegaItems(),
    ]);
    const config = normalizeMegaMenuConfig(settings?.megaMenu);

    return NextResponse.json({
      success: true,
      data: {
        config,
        liveCategories: liveItems,
      },
    });
  },
);

export const PUT = withApi(
  {
    auth: "admin",
    demo: "block-mutations",
    rateLimit: { action: "admin:mega-menu:save", preset: "moderate" },
  },
  async ({ request }) => {
    const body = MegaMenuPayloadSchema.parse(await request.json());

    await Settings.updateOne(
      {},
      { $set: { megaMenu: body } },
      { upsert: true },
    );

    revalidateAllStorefrontContent();

    return NextResponse.json({
      success: true,
      message: "Mega Menu saved successfully",
      data: body,
    });
  },
);
