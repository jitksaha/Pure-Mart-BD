import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/handler";
import {
  revalidateAllStorefrontContent,
  revalidateStorefrontLayouts,
} from "@/lib/cache-invalidation";

/**
 * POST /api/admin/cache/clear
 * One-click admin cache clear for all storefront pages, layouts, settings, and catalog tags.
 */
export const POST = withApi(
  {
    auth: "admin",
    demo: "block-mutations",
    rateLimit: { action: "admin:cache:clear", preset: "moderate" },
  },
  async () => {
    revalidateAllStorefrontContent();
    revalidateStorefrontLayouts();

    return NextResponse.json({
      success: true,
      message: "All storefront & settings caches cleared successfully",
      clearedAt: new Date().toISOString(),
    });
  },
);
