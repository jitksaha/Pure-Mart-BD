import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve("public/pure-mart-bd");
const dirs = [
  OUT_DIR,
  path.join(OUT_DIR, "banners"),
  path.join(OUT_DIR, "categories"),
  path.join(OUT_DIR, "brands"),
  path.join(OUT_DIR, "products"),
];
for (const d of dirs) fs.mkdirSync(d, { recursive: true });

// 1. Logo (light background + dark background) — Luxury Minimal Palette
const logoLight = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 56" width="280" height="56">
  <rect x="2" y="6" width="44" height="44" rx="12" fill="#163D32"/>
  <path d="M24 15c-6 4-9 10-8 16 4-1 8-4 10-9 1 5 0 10-3 14 6-2 10-8 9-15-1-3-4-5-8-6z" fill="#D8C8A8"/>
  <circle cx="24" cy="37" r="3" fill="#A5B89A"/>
  <text x="56" y="34" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="24" fill="#282923">Pure Mart</text>
  <rect x="176" y="15" width="38" height="22" rx="6" fill="#163D32"/>
  <text x="195" y="31" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="14" fill="#D8C8A8">BD</text>
  <text x="57" y="48" font-family="system-ui,-apple-system,sans-serif" font-weight="600" font-size="10.5" fill="#64675D" letter-spacing="1.2">SAFE &amp; ORGANIC GROCERY</text>
</svg>`;

const logoDark = logoLight.replace('fill="#282923">Pure Mart', 'fill="#FFFFFF">Pure Mart');
fs.writeFileSync(path.join(OUT_DIR, "logo.svg"), logoLight);
fs.writeFileSync(path.join(OUT_DIR, "logo-dark.svg"), logoDark);

// 2. Hero & Promo Banners (1200x480)
function makeBanner({ title, subtitle, badge, priceTag, bg1, bg2, accent, iconPath }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 480" width="1200" height="480">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="480" rx="20" fill="url(#g)"/>
  <circle cx="960" cy="240" r="220" fill="${accent}" opacity="0.14"/>
  <circle cx="960" cy="240" r="150" fill="${accent}" opacity="0.22"/>
  <rect x="72" y="72" width="210" height="36" rx="18" fill="${accent}"/>
  <text x="177" y="95" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="15" fill="#ffffff">${badge}</text>
  <text x="72" y="175" font-family="system-ui,sans-serif" font-weight="800" font-size="52" fill="#ffffff">${title}</text>
  <text x="72" y="232" font-family="system-ui,sans-serif" font-weight="500" font-size="24" fill="#f1f5f9">${subtitle}</text>
  <rect x="72" y="280" width="230" height="58" rx="12" fill="#ffffff"/>
  <text x="187" y="317" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="22" fill="#041f1e">${priceTag}</text>
  <g transform="translate(860,140) scale(8)" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    ${iconPath}
  </g>
</svg>`;
}

const banners = [
  {
    file: "hero-honey.svg",
    title: "Sundarban Raw Honey",
    subtitle: "100% Pure, Lab-Tested Wild Forest Honey — Harvested Fresh",
    badge: "BEST SELLER • SAVE ৳100",
    priceTag: "Shop Now • ৳2,400",
    bg1: "#041f1e",
    bg2: "#0d3b38",
    accent: "#f48721",
    iconPath: '<path d="M12 2L4 7v10l8 5 8-5V7l-8-5z"/><path d="M12 22V12"/><path d="M20 7l-8 5-8-5"/>',
  },
  {
    file: "hero-gurr.svg",
    title: "Khejuri Patali Gurr",
    subtitle: "Traditional Winter Date Palm Jaggery — Zero Chemicals",
    badge: "PRE-ORDER • SAVE 9%",
    priceTag: "Order 2kg • ৳1,550",
    bg1: "#5c2d0c",
    bg2: "#9a4a12",
    accent: "#f48721",
    iconPath: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>',
  },
  {
    file: "hero-oil.svg",
    title: "Cold-Pressed Mustard Oil",
    subtitle: "Wood-Ghani Deshi Mustard Oil & Pure Gawa Ghee",
    badge: "FREE DELIVERY OFFER",
    priceTag: "5 Liter • ৳1,700",
    bg1: "#1e293b",
    bg2: "#041f1e",
    accent: "#8bc34a",
    iconPath: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  },
  {
    file: "promo-shosti.svg",
    title: "Shosti & Pure Mart Combo",
    subtitle: "Save up to 14% on Ghee, Honey, Gurr & Cooking Essentials",
    badge: "EXCLUSIVE COMBO DEALS",
    priceTag: "Explore Combos →",
    bg1: "#f48721",
    bg2: "#d96b08",
    accent: "#041f1e",
    iconPath: '<path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/>',
  },
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

for (const b of banners) {
  fs.writeFileSync(
    path.join(OUT_DIR, "banners", b.file),
    makeBanner({
      ...b,
      title: esc(b.title),
      subtitle: esc(b.subtitle),
      badge: esc(b.badge),
      priceTag: esc(b.priceTag),
    }),
  );
}

// 3. Category Icons (160x160)
const categories = [
  { slug: "offer-zone", label: "Offer Zone", color: "#e53935", emoji: "%" },
  { slug: "honey", label: "Honey", color: "#f48721", emoji: "🍯" },
  { slug: "oil-ghee", label: "Oil & Ghee", color: "#d97706", emoji: "🫙" },
  { slug: "gurr", label: "Gurr", color: "#92400e", emoji: "🟤" },
  { slug: "dates", label: "Dates", color: "#78350f", emoji: "🌴" },
  { slug: "spices", label: "Spices", color: "#dc2626", emoji: "🌶️" },
  { slug: "nuts-seeds", label: "Nuts & Seeds", color: "#ca8a04", emoji: "🥜" },
  { slug: "beverage", label: "Beverage", color: "#15803d", emoji: "🍵" },
  { slug: "rice", label: "Rice", color: "#4d7c0f", emoji: "🌾" },
  { slug: "flours-lentils", label: "Flours & Lentils", color: "#b45309", emoji: "🥣" },
  { slug: "organic-certified", label: "Organic", color: "#16a34a", emoji: "🌿" },
  { slug: "pickle", label: "Pickle", color: "#be123c", emoji: "🥭" },
  { slug: "functional-food", label: "Functional", color: "#0f766e", emoji: "💚" },
  { slug: "combos", label: "Combos", color: "#f48721", emoji: "🎁" },
];

for (const c of categories) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <rect width="160" height="160" rx="28" fill="#fff7ed" stroke="#fed7aa" stroke-width="2"/>
  <circle cx="80" cy="70" r="40" fill="${c.color}" opacity="0.14"/>
  <text x="80" y="84" text-anchor="middle" font-size="44" font-family="system-ui,sans-serif">${c.emoji}</text>
  <text x="80" y="138" text-anchor="middle" font-size="14" font-weight="700" font-family="system-ui,sans-serif" fill="#222831">${esc(c.label)}</text>
</svg>`;
  fs.writeFileSync(path.join(OUT_DIR, "categories", `${c.slug}.svg`), svg);
}

// 4. Brand Logos (240x68, borderless)
const brands = [
  { slug: "pure-mart-bd", name: "Pure Mart BD", sub: "Flagship Organic", color: "#f48721" },
  { slug: "sundarban-gold", name: "Sundarban Gold", sub: "Wild Forest Honey", color: "#d97706" },
  { slug: "khejuri", name: "Khejuri", sub: "Jashore Date Gurr", color: "#78350f" },
  { slug: "shosti-food", name: "Shosti Food", sub: "Cold-Pressed Oils", color: "#041f1e" },
  { slug: "glarvest", name: "Glarvest", sub: "Organic Certified", color: "#15803d" },
  { slug: "karkuma", name: "Karkuma", sub: "Functional Wellness", color: "#0f766e" },
];

for (const br of brands) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 68" width="240" height="68">
  <rect x="4" y="8" width="52" height="52" rx="14" fill="${br.color}"/>
  <text x="30" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="22" fill="#ffffff">${br.name[0]}</text>
  <text x="72" y="32" font-family="system-ui,sans-serif" font-weight="800" font-size="20" fill="#222831">${esc(br.name)}</text>
  <text x="72" y="54" font-family="system-ui,sans-serif" font-weight="600" font-size="13" fill="#64748b">${esc(br.sub)}</text>
</svg>`;
  fs.writeFileSync(path.join(OUT_DIR, "brands", `${br.slug}.svg`), svg);
}

// 5. Product Card Square Images (600x600)
const products = [
  { slug: "sundarban-honey-1kg", title: "Sundarban Honey", weight: "1kg", color: "#f59e0b", bg: "#fffbeb", badge: "Save ৳100", emoji: "🍯" },
  { slug: "gawa-ghee-1kg", title: "Pure Gawa Ghee", weight: "1kg", color: "#eab308", bg: "#fefce8", badge: "Best Selling", emoji: "🧈" },
  { slug: "deshi-mustard-oil-5l", title: "Deshi Mustard Oil", weight: "5 Liter", color: "#d97706", bg: "#fff7ed", badge: "Save ৳100", emoji: "🫙" },
  { slug: "black-seed-honey-1kg", title: "Black Seed Honey", weight: "1kg", color: "#78350f", bg: "#faf5ff", badge: "Save ৳50", emoji: "🍯" },
  { slug: "honey-nuts-800g", title: "Honey Nuts", weight: "800gm", color: "#b45309", bg: "#fffbeb", badge: "Save 6%", emoji: "🥜" },
  { slug: "honey-with-comb-500g", title: "Honey With Comb", weight: "500g", color: "#f48721", bg: "#fff7ed", badge: "Pure Raw", emoji: "🍯" },
  { slug: "sundarban-honey-sachet-box", title: "Sundarban Honey Box", weight: "15g x 24", color: "#f48721", bg: "#fffbeb", badge: "New Arrival", emoji: "📦" },
  { slug: "lychee-flower-honey-1kg", title: "Lychee Flower Honey", weight: "1kg", color: "#ea580c", bg: "#fff7ed", badge: "Free Delivery", emoji: "🌸" },
  { slug: "patali-danadar-combo", title: "Patali Danadar Combo", weight: "Combo Pack", color: "#92400e", bg: "#fff7ed", badge: "Combo Offer", emoji: "🎁" },
  { slug: "ghee-gurr-winter-combo", title: "Ghee & Gurr Combo", weight: "Winter Pack", color: "#d97706", bg: "#fefce8", badge: "Combo Offer", emoji: "🎁" },
  { slug: "honey-patali-combo", title: "Honey & Patali Combo", weight: "Combo Pack", color: "#f48721", bg: "#fff7ed", badge: "Combo Offer", emoji: "🎁" },
  { slug: "khejuri-gurr-special-combo", title: "Khejuri Gurr Special", weight: "Combo Pack", color: "#78350f", bg: "#fffbeb", badge: "Save 13.6%", emoji: "🎁" },
  { slug: "ajwa-dates-1kg", title: "Ajwa Premium Dates", weight: "1kg Large", color: "#78350f", bg: "#faf8f5", badge: "Save 12%", emoji: "🌴" },
  { slug: "egyptian-medjool-1kg", title: "Egyptian Medjool", weight: "1kg Large", color: "#92400e", bg: "#fff7ed", badge: "Fresh Stock", emoji: "🌴" },
  { slug: "safawi-kalmi-dates-500g", title: "Safawi Kalmi Dates", weight: "500g", color: "#b45309", bg: "#fffbeb", badge: "A Grade", emoji: "🌴" },
  { slug: "cumin-jira-powder-500g", title: "Cumin (Jira) Powder", weight: "500gm", color: "#b91c1c", bg: "#fef2f2", badge: "Stone Ground", emoji: "🌶️" },
  { slug: "shahi-masala-combo", title: "Shahi Masala Combo", weight: "Spice Pack", color: "#dc2626", bg: "#fef2f2", badge: "Combo", emoji: "🫚" },
  { slug: "masoor-dal-1kg", title: "Deshi Masoor Dal", weight: "1kg", color: "#ea580c", bg: "#fff7ed", badge: "Daily Staple", emoji: "🥣" },
  { slug: "lal-chal-5kg", title: "Organic Lal Chal", weight: "5kg", color: "#65a30d", bg: "#f7fee7", badge: "Unpolished", emoji: "🌾" },
  { slug: "panch-foron-50g", title: "Whole Panch Foron", weight: "50g", color: "#ca8a04", bg: "#fefce8", badge: "Fresh", emoji: "🌿" },
  { slug: "organic-apple-cider-500ml", title: "Organic Apple Cider", weight: "500ml", color: "#16a34a", bg: "#f0fdf4", badge: "Certified", emoji: "🍎" },
  { slug: "karkuma-immune-plus", title: "Karkuma Immune Plus", weight: "120 Caps", color: "#0f766e", bg: "#f0fdfa", badge: "Organic", emoji: "💚" },
  { slug: "cashew-nuts-1kg", title: "Cashew Nuts", weight: "1kg Medium", color: "#d97706", bg: "#fffbeb", badge: "Premium", emoji: "🥜" },
  { slug: "glarvest-olive-oil-500ml", title: "Extra Virgin Olive Oil", weight: "500ml", color: "#15803d", bg: "#f0fdf4", badge: "Certified", emoji: "🫒" },
  { slug: "patali-gurr-2kg", title: "Khejuri Patali Gurr", weight: "2kg", color: "#78350f", bg: "#fff7ed", badge: "PRE ORDER", emoji: "🟤" },
];

for (const p of products) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="${p.bg}"/>
  <circle cx="300" cy="275" r="165" fill="${p.color}" opacity="0.14"/>
  <circle cx="300" cy="275" r="120" fill="#ffffff" stroke="${p.color}" stroke-width="4" opacity="0.9"/>
  <text x="300" y="305" text-anchor="middle" font-size="112" font-family="system-ui,sans-serif">${p.emoji}</text>
  <rect x="180" y="455" width="240" height="44" rx="22" fill="#041f1e"/>
  <text x="300" y="484" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="20" fill="#ffffff">${esc(p.weight)}</text>
  <text x="300" y="545" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="22" fill="#222831">${esc(p.title)}</text>
</svg>`;
  fs.writeFileSync(path.join(OUT_DIR, "products", `${p.slug}.svg`), svg);
}

console.log(`Generated Pure Mart BD assets in ${OUT_DIR}`);
