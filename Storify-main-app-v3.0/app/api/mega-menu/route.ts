import { NextResponse } from "next/server";
import { getSettingsLean } from "@/models/settings.model";
import {
  buildLiveCategoryMegaItems,
  mergeMegaMenuWithLiveCategories,
  normalizeMegaMenuConfig,
} from "@/lib/mega-menu";

export const dynamic = "force-dynamic";

/**
 * GET /api/mega-menu
 * Returns the effective Mega Menu configuration merged with live active categories.
 */
export async function GET() {
  try {
    const [settings, liveItems] = await Promise.all([
      getSettingsLean(),
      buildLiveCategoryMegaItems(),
    ]);
    const config = normalizeMegaMenuConfig(settings?.megaMenu);
    const effective = mergeMegaMenuWithLiveCategories(config, liveItems);

    return NextResponse.json({
      success: true,
      data: effective,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to load mega menu",
      },
      { status: 500 },
    );
  }
}
