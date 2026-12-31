import { NextRequest } from "next/server";
import OpenAI from "openai";
import sharp from "sharp";
import { errorResponse, successResponse } from "@/lib/api/response";
import { rateLimitByIP } from "@/lib/api/rate-limit-middleware";
import { connectDB } from "@/lib/db";
import { Brand, Category, Product } from "@/models";
import { withApi } from "@/lib/api/handler";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface VisualSignals {
  primaryKeyword: string;
  secondaryKeywords: string[];
  categorySlug: string;
  brandHint: string;
  packagingForm: string;
  colorCategories: string[];
}

const GROCERY_SYNONYMS: Record<string, string[]> = {
  honey: ["honey", "modhu", "sundarban", "black seed", "kalojira", "lychee", "comb", "sachet"],
  ghee: ["ghee", "gawa", "butter", "clarified"],
  oil: ["oil", "mustard", "sorisha", "olive", "extra virgin", "glarvest", "shosti"],
  gurr: ["gurr", "jaggery", "patali", "khejuri", "danadar", "jhola", "molasses"],
  dates: ["dates", "khejur", "ajwa", "medjool", "safawi", "kalmi", "sukkari", "mabroom"],
  spices: ["spice", "cumin", "jira", "masala", "turmeric", "holud", "panch foron", "powder"],
  nuts: ["nuts", "cashew", "kaju", "almond", "badam", "chia", "seeds"],
  rice: ["rice", "chal", "lal chal", "red rice", "dal", "masoor", "lentil"],
  organic: ["organic", "apple cider", "vinegar", "karkuma", "immune", "capsule", "certified"],
  combo: ["combo", "pack", "bundle", "offer"],
};

function extractFilenameTokens(filename: string): string[] {
  return filename
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 3 &&
        !/^\d+$/.test(t) &&
        !["img", "image", "photo", "png", "jpg", "jpeg", "webp", "screenshot"].includes(t),
    );
}

/**
 * Compute dominant RGB channel stats via sharp to infer grocery category affinity
 * (e.g., golden/amber -> honey/oil/ghee, dark brown -> dates/gurr, green -> organic/olive).
 */
async function inferColorCategories(buffer: Buffer): Promise<string[]> {
  try {
    const stats = await sharp(buffer).resize(32, 32, { fit: "cover" }).stats();
    const [r, g, b] = stats.channels.slice(0, 3).map((c) => c.mean);

    if (g > r + 10 && g > b + 10) {
      return ["organic-certified", "oil-ghee"];
    }
    if (r > 155 && g > 95 && b < 100) {
      return ["honey", "oil-ghee", "gurr"];
    }
    if (r < 110 && g < 85 && b < 70) {
      return ["dates", "gurr", "honey"];
    }
    if (r > 135 && g < 95 && b < 80) {
      return ["spices", "flours-lentils"];
    }
    return [];
  } catch {
    return [];
  }
}

async function extractVisualSignalsWithOpenAI(
  base64: string,
  mimeType: string,
): Promise<Partial<VisualSignals> | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const client = new OpenAI({ apiKey });
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 180,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this grocery/food product image for an organic Bangladeshi store (Pure Mart BD). Return ONLY valid JSON with keys:
- "primaryKeyword": 1-2 English words (e.g. "honey", "ghee", "mustard oil", "dates", "gurr", "cumin", "apple cider vinegar", "olive oil", "cashew", "rice", "dal", "combo")
- "secondaryKeywords": array of 3-5 related English/Bangla-romanized terms (e.g. ["sundarban", "raw", "jar", "modhu"])
- "categorySlug": one of ["honey","oil-ghee","gurr","dates","spices","nuts-seeds","beverage","rice","flours-lentils","organic-certified","pickle","combos",""]
- "brandHint": one of ["pure-mart-bd","sundarban-gold","khejuri","shosti-food","glarvest","karkuma",""]
- "packagingForm": one of ["jar","bottle","box","sachet","pouch","combo","loose",""]`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
                detail: "low",
              },
            },
          ],
        },
      ],
    });
    const raw = response.choices[0]?.message?.content?.trim();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VisualSignals>;
    return {
      primaryKeyword: typeof parsed.primaryKeyword === "string" ? parsed.primaryKeyword.toLowerCase().trim() : "",
      secondaryKeywords: Array.isArray(parsed.secondaryKeywords)
        ? parsed.secondaryKeywords.filter((k): k is string => typeof k === "string").map((k) => k.toLowerCase().trim())
        : [],
      categorySlug: typeof parsed.categorySlug === "string" ? parsed.categorySlug.toLowerCase().trim() : "",
      brandHint: typeof parsed.brandHint === "string" ? parsed.brandHint.toLowerCase().trim() : "",
      packagingForm: typeof parsed.packagingForm === "string" ? parsed.packagingForm.toLowerCase().trim() : "",
    };
  } catch {
    return null;
  }
}

export const POST = withApi({}, async ({ request }: { request: NextRequest }) => {
  await rateLimitByIP(request, "browse");

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("image");
  if (!(file instanceof File)) {
    return errorResponse("Please upload an image file.", 400);
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return errorResponse("Only JPG, PNG, and WEBP images are supported.", 400);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return errorResponse("Image must be smaller than 4 MB.", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");

  const [aiSignals, colorCategories] = await Promise.all([
    extractVisualSignalsWithOpenAI(base64, file.type),
    inferColorCategories(buffer),
  ]);

  const filenameTokens = extractFilenameTokens(file.name);
  const primaryKeyword =
    aiSignals?.primaryKeyword || filenameTokens[0] || "";

  const expandedSynonyms = new Set<string>(aiSignals?.secondaryKeywords || []);
  for (const token of [primaryKeyword, ...filenameTokens]) {
    if (!token) continue;
    for (const [group, words] of Object.entries(GROCERY_SYNONYMS)) {
      if (token.includes(group) || words.some((w) => token.includes(w))) {
        words.forEach((w) => expandedSynonyms.add(w));
      }
    }
  }

  const signals: VisualSignals = {
    primaryKeyword,
    secondaryKeywords: Array.from(expandedSynonyms).slice(0, 10),
    categorySlug: aiSignals?.categorySlug || "",
    brandHint: aiSignals?.brandHint || "",
    packagingForm: aiSignals?.packagingForm || "",
    colorCategories,
  };

  await connectDB();

  const [products, categories, brands] = await Promise.all([
    Product.find({ status: "active" })
      .select("_id name title slug price comparePrice images tags shortDescription category brand featured rating")
      .lean(),
    Category.find({ isActive: true }).select("_id slug name").lean(),
    Brand.find({ isActive: true }).select("_id slug name").lean(),
  ]);

  const catSlugById = new Map(categories.map((c) => [String(c._id), String(c.slug)]));
  const brandSlugById = new Map(brands.map((b) => [String(b._id), String(b.slug)]));

  const scored = products
    .map((p) => {
      const name = String(p.name || p.title || "").toLowerCase();
      const slug = String(p.slug || "").toLowerCase();
      const desc = String(p.shortDescription || "").toLowerCase();
      const tags = Array.isArray(p.tags) ? p.tags.join(" ").toLowerCase() : "";
      const catSlug = p.category ? catSlugById.get(String(p.category)) || "" : "";
      const brandSlug = p.brand ? brandSlugById.get(String(p.brand)) || "" : "";

      let score = 0;

      // 1. Primary keyword match (strongest signal)
      if (signals.primaryKeyword) {
        if (name.includes(signals.primaryKeyword) || slug.includes(signals.primaryKeyword)) {
          score += 50;
        } else if (desc.includes(signals.primaryKeyword) || tags.includes(signals.primaryKeyword)) {
          score += 25;
        }
      }

      // 2. Category match
      if (signals.categorySlug && catSlug === signals.categorySlug) {
        score += 30;
      }

      // 3. Brand match
      if (signals.brandHint && brandSlug === signals.brandHint) {
        score += 25;
      }

      // 4. Secondary / synonym keyword hits
      for (const kw of signals.secondaryKeywords) {
        if (kw.length < 3) continue;
        if (name.includes(kw) || slug.includes(kw)) score += 15;
        else if (desc.includes(kw) || tags.includes(kw)) score += 8;
      }

      // 5. Packaging form match (box, sachet, combo, liter, jar)
      if (signals.packagingForm && (name.includes(signals.packagingForm) || desc.includes(signals.packagingForm))) {
        score += 12;
      }

      // 6. Color-affinity boost from sharp histogram
      if (catSlug && signals.colorCategories.includes(catSlug)) {
        score += 10;
      }

      // Tie-breaker for featured items
      if (p.featured) score += 2;

      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const maxScore = Math.max(scored[0]?.score || 1, 50);

  return successResponse({
    query: signals.primaryKeyword || signals.categorySlug || "Similar Products",
    detectedCategory: signals.categorySlug || signals.colorCategories[0] || "",
    products: scored.map(({ product, score }) => ({
      ...product,
      matchPercent: Math.min(99, Math.max(45, Math.round((score / maxScore) * 98))),
    })),
  });
});
