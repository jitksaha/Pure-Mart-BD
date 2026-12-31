import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("Missing MONGODB_URI in environment.");
  process.exit(1);
}

const now = new Date();
const id = () => randomUUID();

const CATEGORIES = [
  { name: "Offer Zone", slug: "offer-zone", featured: true, order: 1, image: "/pure-mart-bd/categories/offer-zone.svg", description: "Best discounts & seasonal offers at Pure Mart BD." },
  { name: "Honey", slug: "honey", featured: true, order: 2, image: "/pure-mart-bd/categories/honey.svg", description: "100% pure Sundarban, Black Seed, Lychee & Sidr honey." },
  { name: "Oil & Ghee", slug: "oil-ghee", featured: true, order: 3, image: "/pure-mart-bd/categories/oil-ghee.svg", description: "Cold-pressed Deshi Mustard Oil, Extra Virgin Olive Oil & Pure Gawa Ghee." },
  { name: "Gurr", slug: "gurr", featured: true, order: 4, image: "/pure-mart-bd/categories/gurr.svg", description: "Traditional Jashore Khejuri Patali & Danadar Jhola Gurr." },
  { name: "Dates", slug: "dates", featured: true, order: 5, image: "/pure-mart-bd/categories/dates.svg", description: "Fresh Ajwa, Egyptian Medjool, Safawi & Sukkari dates." },
  { name: "Spices", slug: "spices", featured: true, order: 6, image: "/pure-mart-bd/categories/spices.svg", description: "Stone-ground pure spices, Cumin, Turmeric & Shahi Masala." },
  { name: "Nuts & Seeds", slug: "nuts-seeds", featured: true, order: 7, image: "/pure-mart-bd/categories/nuts-seeds.svg", description: "Premium Cashews, Almonds, Chia & Pumpkin seeds." },
  { name: "Beverage", slug: "beverage", featured: true, order: 8, image: "/pure-mart-bd/categories/beverage.svg", description: "Organic Green Tea, Sylhet Black Tea & Artisanal Coffee." },
  { name: "Rice", slug: "rice", featured: true, order: 9, image: "/pure-mart-bd/categories/rice.svg", description: "Unpolished Lal Chal, Kalijira & Aromatic Chinigura rice." },
  { name: "Flours & Lentils", slug: "flours-lentils", featured: true, order: 10, image: "/pure-mart-bd/categories/flours-lentils.svg", description: "Deshi Masoor Dal, Organic Atta & Whole Grain flours." },
  { name: "Organic Certified", slug: "organic-certified", featured: true, order: 11, image: "/pure-mart-bd/categories/organic-certified.svg", description: "Lab-tested organic certified pantry & wellness essentials." },
  { name: "Pickle", slug: "pickle", featured: false, order: 12, image: "/pure-mart-bd/categories/pickle.svg", description: "Homemade Mango, Olive & Garlic pickles in mustard oil." },
  { name: "Combos", slug: "combos", featured: true, order: 13, image: "/pure-mart-bd/categories/combos.svg", description: "Exclusive value combo packs with extra savings." },
];

const BRANDS = [
  { name: "Pure Mart BD", slug: "pure-mart-bd", logo: "/pure-mart-bd/brands/pure-mart-bd.svg", description: "Flagship safe & organic grocery brand of Bangladesh.", featured: true, order: 1 },
  { name: "Sundarban Gold", slug: "sundarban-gold", logo: "/pure-mart-bd/brands/sundarban-gold.svg", description: "Raw forest honey harvested ethically from Sundarbans.", featured: true, order: 2 },
  { name: "Khejuri", slug: "khejuri", logo: "/pure-mart-bd/brands/khejuri.svg", description: "Authentic Jashore winter date palm jaggery.", featured: true, order: 3 },
  { name: "Shosti Food", slug: "shosti-food", logo: "/pure-mart-bd/brands/shosti-food.svg", description: "Wood-ghani cold-pressed oils & pure dairy ghee.", featured: true, order: 4 },
  { name: "Glarvest", slug: "glarvest", logo: "/pure-mart-bd/brands/glarvest.svg", description: "Organic certified extra virgin oils & superfoods.", featured: true, order: 5 },
  { name: "Karkuma", slug: "karkuma", logo: "/pure-mart-bd/brands/karkuma.svg", description: "USDA organic certified wellness & functional foods.", featured: true, order: 6 },
];

const PRODUCTS = [
  // Top Selling (4)
  { name: "Sundarban Honey 1kg", slug: "sundarban-honey-1kg", price: 2400, comparePrice: 2500, category: "honey", brand: "sundarban-gold", featured: true, collections: ["top-selling", "all-natural-honey"], tags: ["Best Selling", "Save ৳100"], image: "https://cdn.ghorerbazar.com/productImages/rw8X91796203326-light-1600x1600.jpeg", shortDescription: "100% pure, raw wild forest Sundarban honey — lab-tested for purity." },
  { name: "Gawa Ghee 1kg", slug: "gawa-ghee-1kg", price: 1940, comparePrice: 1990, category: "oil-ghee", brand: "shosti-food", featured: true, collections: ["top-selling", "cooking-essentials"], tags: ["Best Selling", "Save ৳50"], image: "https://cdn.ghorerbazar.com/productImages/osjEl1796203399-light-1600x1600.jpeg", shortDescription: "Rich aromatic traditional Gawa Ghee made from pure cow milk." },
  { name: "Deshi Mustard Oil 5 liter", slug: "deshi-mustard-oil-5l", price: 1700, comparePrice: 1800, category: "oil-ghee", brand: "shosti-food", featured: true, collections: ["top-selling", "cooking-essentials"], tags: ["Best Selling", "Save ৳100"], image: "https://cdn.ghorerbazar.com/productImages/9Bxtb1796203465-light-1000x1000.jpeg", shortDescription: "Wood-ghani cold-pressed Deshi Mustard Oil, 5 Liter family jar." },
  { name: "Black Seed Honey 1kg", slug: "black-seed-honey-1kg", price: 1550, comparePrice: 1600, category: "honey", brand: "sundarban-gold", featured: true, collections: ["top-selling", "all-natural-honey"], tags: ["Best Selling", "Save ৳50"], image: "https://cdn.ghorerbazar.com/productImages/AHjUO1796203291-light-1600x1600.jpeg", shortDescription: "Pure Kalojira (Black Seed) flower honey packed with natural antioxidants." },

  // All Natural Honey (additional)
  { name: "Black Seed Honey 500g", slug: "black-seed-honey-500g", price: 850, comparePrice: 900, category: "honey", brand: "sundarban-gold", featured: false, collections: ["all-natural-honey"], tags: ["Save 6%"], image: "https://cdn.ghorerbazar.com/productImages/UaiPN1793514068-light-1000x1000.jpg", shortDescription: "Pure Kalojira flower honey 500g glass jar." },
  { name: "Honey Nuts 800gm", slug: "honey-nuts-800g", price: 1600, comparePrice: 1700, category: "honey", brand: "pure-mart-bd", featured: true, collections: ["all-natural-honey", "nuts-seeds"], tags: ["Save 6%"], image: "https://cdn.ghorerbazar.com/productImages/Fqj7H1796203207-light-1600x1600.jpeg", shortDescription: "Crunchy almonds, cashews, walnuts & raisins infused in pure raw honey." },
  { name: "Honey with comb 500g", slug: "honey-with-comb-500g", price: 1000, comparePrice: 1100, category: "honey", brand: "sundarban-gold", featured: false, collections: ["all-natural-honey"], tags: ["Pure Raw"], image: "https://cdn.ghorerbazar.com/productImages/0ldaX1767531519.jpg", shortDescription: "Unfiltered raw honeycomb submerged in pure golden honey." },
  { name: "Sundarban Honey 15g X 24 pcs (BOX)", slug: "sundarban-honey-sachet-box", price: 768, comparePrice: 820, category: "honey", brand: "sundarban-gold", featured: false, collections: ["all-natural-honey"], tags: ["New Arrival"], image: "https://cdn.ghorerbazar.com/productImages/xtAP01776075952.png", shortDescription: "Convenient travel & office single-serve 15g honey sachets (24 pack)." },
  { name: "Lychee Flower Honey 1kg", slug: "lychee-flower-honey-1kg", price: 1400, comparePrice: 1500, category: "honey", brand: "pure-mart-bd", featured: true, collections: ["all-natural-honey"], tags: ["Free Delivery"], image: "https://cdn.ghorerbazar.com/productImages/nlewP1793514187-light-1000x1000.jpg", shortDescription: "Fragrant single-origin Dinajpur Lychee Blossom honey." },

  // Exclusive Combo Deals (5)
  { name: "Patali Danadar Combo Pack", slug: "patali-danadar-combo", price: 1450, comparePrice: 1650, category: "combos", brand: "khejuri", featured: true, collections: ["exclusive-combo-deals"], tags: ["Combo Offer"], image: "https://cdn.ghorerbazar.com/storage/combos/QxMlHe42G1cWaFo7KyEPFsrDwEGQrseeA3R59vav.jpg", shortDescription: "Jashore Khejuri Patali Gurr + Danadar Jhola Gurr winter value combo." },
  { name: "Patali Jhola Combo Pack", slug: "patali-jhola-combo", price: 1430, comparePrice: 1630, category: "combos", brand: "khejuri", featured: true, collections: ["exclusive-combo-deals"], tags: ["Combo Offer"], image: "https://cdn.ghorerbazar.com/storage/combos/M5nFC4NoHgQJW4YSBboJm9C3c5tSrUXUC3nYjlM1.jpg", shortDescription: "Patali & Jhola Gurr winter combo pack." },
  { name: "Khejuri Gurr Special Combo Pack", slug: "khejuri-gurr-special-combo", price: 2100, comparePrice: 2430, category: "combos", brand: "khejuri", featured: true, collections: ["exclusive-combo-deals"], tags: ["Combo Offer"], image: "https://cdn.ghorerbazar.com/storage/combos/6QMuIqQeyoJXXUnEzGVO8DApiHxAT52UvCXqQ9tx.jpg", shortDescription: "Complete Jashore date palm jaggery collection for festive cooking." },
  { name: "Ghee & Gurr Winter Combo Pack", slug: "ghee-gurr-winter-combo", price: 2600, comparePrice: 2900, category: "combos", brand: "pure-mart-bd", featured: true, collections: ["exclusive-combo-deals"], tags: ["Combo Offer"], image: "https://cdn.ghorerbazar.com/storage/combos/tqMWZUy0jxcmJ1b0AWNo4VHP0mEJ4ENFXo0t1bNC.jpg", shortDescription: "Pure Gawa Ghee paired with fresh Khejuri Patali Gurr for winter pitha." },
  { name: "Honey & Patali Combo Pack", slug: "honey-patali-combo", price: 2700, comparePrice: 2950, category: "combos", brand: "pure-mart-bd", featured: true, collections: ["exclusive-combo-deals"], tags: ["Combo Offer"], image: "https://cdn.ghorerbazar.com/storage/combos/o7e59sGnTMwsL5YMmYeB61fMjwG3ABdLnBGdEOQQ.jpg", shortDescription: "Sundarban Honey + Khejuri Patali Gurr family wellness combo." },

  // Premium Dates (5)
  { name: "Ajwa Premium Fresh Dates 1kg (Large)", slug: "ajwa-dates-1kg", price: 2200, comparePrice: 2500, category: "dates", brand: "pure-mart-bd", featured: true, collections: ["premium-dates"], tags: ["Save 12%"], image: "https://cdn.ghorerbazar.com/productImages/NbzU81795236605-light-1000x1000.jpg", shortDescription: "Authentic Madinah Ajwa dates — soft, rich, and naturally sweet." },
  { name: "Egyptian Medjool Large 1kg", slug: "egyptian-medjool-1kg", price: 2200, comparePrice: 2350, category: "dates", brand: "pure-mart-bd", featured: true, collections: ["premium-dates"], tags: ["Best Selling"], image: "https://cdn.ghorerbazar.com/productImages/iWT8z1796203572-light-1600x1600.jpeg", shortDescription: "Jumbo Egyptian Medjool dates with caramel-like texture." },
  { name: "Safawi / Kalmi Dates (A Grade) 500g", slug: "safawi-kalmi-dates-500g", price: 700, comparePrice: 780, category: "dates", brand: "pure-mart-bd", featured: false, collections: ["premium-dates"], tags: ["Save 10%"], image: "https://cdn.ghorerbazar.com/productImages/lLEg51774852853.jpeg", shortDescription: "Hand-selected Grade-A Safawi Kalmi dates in hygienic 500g pack." },
  { name: "Sukkari Mufattal Dates 1kg", slug: "sukkari-dates-1kg", price: 1450, comparePrice: 1600, category: "dates", brand: "pure-mart-bd", featured: false, collections: ["premium-dates"], tags: ["New Arrival"], image: "https://cdn.ghorerbazar.com/productImages/Dlvpl1796560606-light-1000x1000.jpg", shortDescription: "Sweet golden Saudi Sukkari dates, melt-in-mouth texture." },
  { name: "Mabroom Premium Dates 500g", slug: "mabroom-dates-500g", price: 950, comparePrice: 1050, category: "dates", brand: "pure-mart-bd", featured: false, collections: ["premium-dates"], tags: ["Save 10%"], image: "https://cdn.ghorerbazar.com/productImages/U54YH1796203482-light-1600x1600.jpeg", shortDescription: "Chewy, elongated Madinah Mabroom dates." },

  // Cooking Essentials (Spices, Rice, Dal)
  { name: "Cumin (Jira) Powder 500gm", slug: "cumin-jira-powder-500g", price: 880, comparePrice: 950, category: "spices", brand: "pure-mart-bd", featured: false, collections: ["cooking-essentials"], tags: ["Save 7%"], image: "https://cdn.ghorerbazar.com/productImages/5e9Vi1787487618-light-1000x1000.jpg", shortDescription: "Freshly roasted and stone-ground aromatic Cumin powder." },
  { name: "Shahi Masala Combo", slug: "shahi-masala-combo", price: 1700, comparePrice: 1900, category: "spices", brand: "pure-mart-bd", featured: true, collections: ["cooking-essentials"], tags: ["Offered Items"], image: "https://cdn.ghorerbazar.com/productImages/ABLDV1787487602-light-1000x1000.jpg", shortDescription: "Complete spice box: Cumin, Coriander, Turmeric, Chili & Garam Masala." },
  { name: "Deshi Masoor Dal 1 Kg", slug: "masoor-dal-1kg", price: 185, comparePrice: 200, category: "flours-lentils", brand: "pure-mart-bd", featured: false, collections: ["cooking-essentials"], tags: ["Save 8%"], image: "https://cdn.ghorerbazar.com/productImages/kGxNK1787487507-light-1000x1000.jpg", shortDescription: "Clean, unpolished Deshi red lentils — cooks fast with rich flavor." },
  { name: "Organic Lal Chal (Red Rice) 5 kg", slug: "lal-chal-5kg", price: 675, comparePrice: 750, category: "rice", brand: "pure-mart-bd", featured: false, collections: ["cooking-essentials"], tags: ["Save 10%"], image: "https://cdn.ghorerbazar.com/productImages/jmCvZ1797850365-light-1000x1000.jpg", shortDescription: "Nutrient-rich unpolished red rice sourced from northern Bangladesh." },
  { name: "Whole Panch Foron 50g", slug: "panch-foron-50g", price: 30, comparePrice: 40, category: "spices", brand: "pure-mart-bd", featured: false, collections: ["cooking-essentials"], tags: ["Best Selling"], image: "https://cdn.ghorerbazar.com/productImages/52i8w1789300726-light-1000x1000.jpg", shortDescription: "Traditional 5-spice Bengali tempering blend." },

  // Organic Certified (5)
  { name: "Organic Apple Cider Vinegar 500ml", slug: "organic-apple-cider-500ml", price: 795, comparePrice: 900, category: "organic-certified", brand: "karkuma", featured: true, collections: ["organic-certified"], tags: ["Save 12%"], image: "https://cdn.ghorerbazar.com/productImages/TTSB61772525925.png", shortDescription: "Raw unfiltered organic apple cider vinegar with 'The Mother'." },
  { name: "Karkuma Immune Plus (120 Capsules)", slug: "karkuma-immune-plus", price: 850, comparePrice: 950, category: "organic-certified", brand: "karkuma", featured: false, collections: ["organic-certified"], tags: ["Save 11%"], image: "https://cdn.ghorerbazar.com/productImages/nzvWc1767505402.jpg", shortDescription: "USDA organic turmeric & black pepper wellness supplement." },
  { name: "Glarvest Organic Extra Virgin Olive Oil 500ml", slug: "glarvest-olive-oil-500ml", price: 1400, comparePrice: 1550, category: "organic-certified", brand: "glarvest", featured: true, collections: ["organic-certified"], tags: ["Free Delivery"], image: "https://cdn.ghorerbazar.com/productImages/NNucf1767440969.jpg", shortDescription: "First cold-pressed organic extra virgin olive oil." },
  { name: "Organic Chia Seeds 500g", slug: "organic-chia-seeds-500g", price: 650, comparePrice: 750, category: "organic-certified", brand: "glarvest", featured: false, collections: ["organic-certified", "nuts-seeds"], tags: ["Save 13%"], image: "https://cdn.ghorerbazar.com/productImages/6qLeh1767440861.jpg", shortDescription: "High-fiber organic superfood chia seeds." },
  { name: "Karkuma Organic Honey 400g", slug: "karkuma-organic-honey-400g", price: 780, comparePrice: 850, category: "organic-certified", brand: "karkuma", featured: false, collections: ["organic-certified"], tags: ["New Arrival"], image: "https://cdn.ghorerbazar.com/productImages/wY6RP1767439179.jpg", shortDescription: "USDA organic certified natural wildflower honey." },

  // Additional Gurr & Nuts
  { name: "Khejuri Patali Gurr 2kg", slug: "patali-gurr-2kg", price: 1550, comparePrice: 1700, category: "gurr", brand: "khejuri", featured: true, collections: ["offer-zone"], tags: ["PRE ORDER"], image: "https://cdn.ghorerbazar.com/productImages/EjdDO1796203579-light-1600x1600.jpeg", shortDescription: "Authentic winter Khejuri Patali Gurr made by Jashore gachhis." },
  { name: "Cashew Nuts Medium Size 1kg", slug: "cashew-nuts-1kg", price: 2000, comparePrice: 2200, category: "nuts-seeds", brand: "pure-mart-bd", featured: true, collections: ["offer-zone"], tags: ["Save 9%"], image: "https://cdn.ghorerbazar.com/productImages/xA3NY1796793981-light-2000x2000.jpg", shortDescription: "Crisp, Grade-A whole cashew nuts vacuum-sealed for freshness." },
];

const COLLECTIONS_META = [
  { title: "Top Selling", slug: "top-selling", description: "Customer favorites across Pure Mart BD." },
  { title: "All Natural Honey", slug: "all-natural-honey", description: "Pure raw honey from Sundarban, Dinajpur & Kalojira." },
  { title: "Exclusive Combo Deals", slug: "exclusive-combo-deals", description: "Curated value combos with up to 14% savings." },
  { title: "Premium Dates", slug: "premium-dates", description: "Fresh Ajwa, Medjool & Safawi dates." },
  { title: "Cooking Essentials", slug: "cooking-essentials", description: "Mustard oil, Gawa ghee, spices, rice & lentils." },
  { title: "Organic Certified", slug: "organic-certified", description: "Lab-tested organic certified pantry & wellness products." },
  { title: "Offer Zone", slug: "offer-zone", description: "Limited-time deals and discounted items." },
];

function navLink(label, url, children = []) {
  return {
    id: id(),
    label,
    url,
    icon: "",
    description: "",
    menu: "list",
    megaMenu: "",
    children: children.map(([cl, cu]) => ({
      id: id(),
      label: cl,
      url: cu,
      icon: "",
      description: "",
      menu: "list",
      megaMenu: "",
      children: [],
    })),
  };
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  const db = mongoose.connection.db;
  console.log("✓ Connected to MongoDB");

  // Resolve primary vendor for products
  const vendor = await db.collection("vendors").findOne({});
  const vendorId = vendor?._id ?? new mongoose.Types.ObjectId();

  // 1. Replace Categories, Brands, Collections, Products with Pure Mart BD catalog
  await db.collection("categories").deleteMany({});
  await db.collection("brands").deleteMany({});
  await db.collection("collections").deleteMany({});
  await db.collection("products").deleteMany({});

  const catMap = new Map();
  const catDocs = CATEGORIES.map((c) => {
    const _id = new mongoose.Types.ObjectId();
    catMap.set(c.slug, _id);
    return {
      _id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image: c.image,
      icon: "",
      parentId: null,
      order: c.order,
      isActive: true,
      featured: c.featured,
      seo: { tags: [] },
      productCount: 0,
      options: [],
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
  });
  await db.collection("categories").insertMany(catDocs);
  console.log(`✓ Inserted ${catDocs.length} Pure Mart BD categories`);

  const brandMap = new Map();
  const brandDocs = BRANDS.map((b) => {
    const _id = new mongoose.Types.ObjectId();
    brandMap.set(b.slug, _id);
    return {
      _id,
      name: b.name,
      slug: b.slug,
      description: b.description,
      logo: b.logo,
      website: "https://puremartbd.com",
      order: b.order,
      isActive: true,
      featured: b.featured,
      ownerVendorId: null,
      approvalStatus: "approved",
      deletedAt: null,
      productCount: 0,
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
  });
  await db.collection("brands").insertMany(brandDocs);
  console.log(`✓ Inserted ${brandDocs.length} Pure Mart BD brands`);

  const colMap = new Map();
  const colDocs = COLLECTIONS_META.map((col, idx) => {
    const _id = new mongoose.Types.ObjectId();
    colMap.set(col.slug, _id);
    return {
      _id,
      title: col.title,
      slug: col.slug,
      handle: col.slug,
      description: col.description,
      image: { url: "/pure-mart-bd/banners/promo-shosti.svg", alt: col.title },
      collectionType: "manual",
      products: [],
      conditions: [],
      conditionMatch: "all",
      sortOrder: "manual",
      position: idx,
      status: "active",
      publishing: { onlineStore: true, pointOfSale: true },
      seo: { pageTitle: col.title, handle: col.slug },
      productCount: 0,
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
  });

  const prodDocs = PRODUCTS.map((p, idx) => {
    const _id = new mongoose.Types.ObjectId();
    const catId = catMap.get(p.category);
    const brandId = brandMap.get(p.brand);
    const colIds = p.collections.map((cs) => colMap.get(cs)).filter(Boolean);
    for (const cs of p.collections) {
      const target = colDocs.find((c) => c.slug === cs);
      if (target) {
        target.products.push(_id);
        target.productCount += 1;
      }
    }
    const sku = `PMBD-${String(1001 + idx)}`;
    return {
      _id,
      vendorId,
      productSource: "vendor",
      name: p.name,
      title: p.name,
      slug: p.slug,
      handle: p.slug,
      shortDescription: p.shortDescription,
      description: `<p>${p.shortDescription}</p><p>Sourced directly by <strong>Pure Mart BD</strong> with strict quality assurance and fast nationwide delivery across Bangladesh.</p>`,
      price: p.price,
      comparePrice: p.comparePrice,
      chargeTax: false,
      sku,
      skuNormalized: sku.toLowerCase(),
      stock: 50 + idx * 3,
      images: [p.image],
      media: [{ url: p.image, alt: p.name, type: "image" }],
      category: catId,
      productType: p.category,
      brand: brandId,
      collections: colIds,
      collectionIds: colIds,
      template: "default",
      tags: p.tags,
      attributes: [],
      variants: [],
      options: [],
      seo: { pageTitle: `${p.name} | Pure Mart BD`, handle: p.slug },
      publishing: { onlineStore: true, pointOfSale: true },
      shipping: { requiresShipping: true, weight: 1, weightUnit: "kg" },
      status: "active",
      featured: p.featured,
      rating: 4.8,
      reviewCount: 12 + idx,
      locationInventory: [],
      priceRange: { min: p.price, max: p.price },
      compareAtPriceRange: { min: p.comparePrice, max: p.comparePrice },
      search: {
        text: `${p.name} ${p.slug} ${p.tags.join(" ")} ${p.shortDescription}`.toLowerCase(),
      },
      createdAt: now,
      updatedAt: now,
      __v: 0,
    };
  });

  await db.collection("collections").insertMany(colDocs);
  await db.collection("products").insertMany(prodDocs);
  console.log(`✓ Inserted ${colDocs.length} collections and ${prodDocs.length} Pure Mart BD products`);

  // 2. Update Store Settings (Brand, Currency BDT, GhorerBazar Theme Tokens, Header & Footer)
  const navLinks = [
    navLink("Offer Zone", "/collections/offer-zone"),
    navLink("Combos", "/collections/exclusive-combo-deals"),
    navLink("Honey", "/products?category=honey", [
      ["Sundarban Honey", "/products/sundarban-honey-1kg"],
      ["Black Seed Honey", "/products/black-seed-honey-1kg"],
      ["Lychee Flower Honey", "/products/lychee-flower-honey-1kg"],
      ["Honeycomb", "/products/honey-with-comb-500g"],
      ["Sachet Box", "/products/sundarban-honey-sachet-box"],
    ]),
    navLink("Oil & Ghee", "/products?category=oil-ghee"),
    navLink("Gurr", "/products?category=gurr"),
    navLink("Dates", "/products?category=dates", [
      ["Ajwa Dates", "/products/ajwa-dates-1kg"],
      ["Egyptian Medjool", "/products/egyptian-medjool-1kg"],
      ["Safawi / Kalmi", "/products/safawi-kalmi-dates-500g"],
    ]),
    navLink("Spices", "/products?category=spices", [
      ["Cumin Powder", "/products/cumin-jira-powder-500g"],
      ["Shahi Masala Combo", "/products/shahi-masala-combo"],
      ["Panch Foron", "/products/panch-foron-50g"],
    ]),
    navLink("Nuts & Seeds", "/products?category=nuts-seeds"),
    navLink("Beverage", "/products?category=beverage"),
    navLink("Rice", "/products?category=rice"),
    navLink("Flours & Lentils", "/products?category=flours-lentils"),
    navLink("Organic Certified", "/products?category=organic-certified"),
    navLink("Pickle", "/products?category=pickle"),
    navLink("Brands", "/brands"),
  ];

  const headerBuilder = {
    rows: [
      {
        id: id(),
        columnCount: 3,
        fullWidth: false,
        sticky: false,
        surfaceTone: "light",
        background: { type: "solid", color: "#ffffff" },
        foreground: { type: "solid", color: "#222831" },
        height: 68,
        gap: 16,
        borderBottom: 1,
        borderColor: "#e5e7eb",
        columns: [
          {
            id: id(),
            width: 0,
            justify: "start",
            gap: 12,
            items: [
              { id: id(), type: "brand", size: 170, scrollSize: 150, theme: "light" },
            ],
          },
          {
            id: id(),
            width: 1,
            justify: "center",
            gap: 12,
            items: [
              {
                id: id(),
                type: "searchBar",
                placeholder: "Search in Pure Mart BD...",
                height: 42,
                roundness: 999,
                borderThickness: 1,
              },
            ],
          },
          {
            id: id(),
            width: 0,
            justify: "end",
            gap: 16,
            items: [
              {
                id: id(),
                type: "nav",
                links: [navLink("Track Order", "/track-order")],
              },
              { id: id(), type: "user", showLabel: false },
              { id: id(), type: "icons", keys: ["wishlist", "cart"], size: 22 },
            ],
          },
        ],
      },
      {
        id: id(),
        columnCount: 1,
        fullWidth: true,
        sticky: true,
        surfaceTone: "dark",
        background: { type: "solid", color: "#041f1e" },
        foreground: { type: "solid", color: "#ffffff" },
        height: 44,
        gap: 14,
        columns: [
          {
            id: id(),
            width: 1,
            justify: "center",
            gap: 14,
            items: [
              { id: id(), type: "nav", justify: "center", gap: 16, links: navLinks },
            ],
          },
        ],
      },
    ],
  };

  await db.collection("settings").updateOne(
    {},
    {
      $set: {
        "general.storeName": "Pure Mart BD",
        "general.storeDescription": "Pure Mart BD is an e-commerce platform dedicated to providing safe, pure, and reliable food to every home.",
        "general.storeEmail": "contact@puremartbd.com",
        "general.storePhone": "+880 9642-922922",
        "general.storeAddress": "Rampura, Dhaka, Bangladesh",
        "general.defaultLanguage": "en",
        "general.defaultCurrency": "BDT",
        "general.logoUrl": "/pure-mart-bd/logo.png",
        "general.darkModeLogoUrl": "/pure-mart-bd/logo.png",
        "general.faviconUrl": "/pure-mart-bd/favicon.png",
        "general.appIconUrl": "/pure-mart-bd/app-icon.png",
        "appearance.primaryColor": "#163D32",
        "appearance.secondaryColor": "#A5B89A",
        "appearance.accentColor": "#D8C8A8",
        "appearance.theme": "light",
        "onlineStore.activeTheme": "essential",
        "onlineStore.themeSettings.essential": {
          containerWidth: "fixed",
          tokens: {
            colors: {
              darkMode: "auto",
              light: {
                background: "#FFFFFF",
                surface: "#FFFFFF",
                surfaceAlt: "#EDE7DA",
                text: "#282923",
                textMuted: "#64675D",
                border: "#E2DDD2",
                primary: "#163D32",
                onPrimary: "#FFFFFF",
                secondary: "#A5B89A",
                onSecondary: "#282923",
                accent: "#D8C8A8",
                sale: "#B83A2D",
                rating: "#C69B3A",
                link: "#163D32",
              },
            },
            type: {
              headingFont: "plus-jakarta-sans",
              bodyFont: "plus-jakarta-sans",
              headingWeight: "700",
              headingTracking: -0.01,
              headingTransform: "none",
              buttonFont: "body",
              buttonWeight: "600",
              buttonTransform: "none",
              buttonTracking: 0,
            },
            shape: {
              cardRadius: 8,
              buttonRadius: 8,
              badgeRadius: 999,
              cardBorder: 1,
              cardShadow: "none",
              overlayShadow: "soft",
            },
            layout: {
              pageWidth: "1280",
              pagePadding: 16,
              sliderWidth: "fixed",
              sliderHeight: "threeFifths",
            },
          },
        },
        "header.brand": {
          logoUrl: "/pure-mart-bd/logo.svg",
          logoAlt: "Pure Mart BD",
          darkLogoUrl: "/pure-mart-bd/logo-dark.svg",
          desktopLogoWidth: 170,
          mobileLogoWidth: 132,
        },
        "header.colors.backgroundColor": "#ffffff",
        "header.colors.textColor": "#222831",
        "header.colors.light.backgroundColor": "#ffffff",
        "header.colors.light.textColor": "#222831",
        "header.search.placeholder": "Search in Pure Mart BD...",
        "header.search.showAiButton": false,
        "header.builder": headerBuilder,
        "footer.brand": {
          source: "custom",
          logoTheme: "light",
          logoUrl: "/pure-mart-bd/logo.svg",
          logoAlt: "Pure Mart BD",
          description: "Pure Mart BD is an e-commerce platform dedicated to providing safe, pure, and reliable food to every home.",
          desktopLogoWidth: 170,
          mobileLogoWidth: 132,
        },
        "footer.contact": {
          source: "custom",
          phone: "+880 9642-922922",
          email: "contact@puremartbd.com",
          address: "Rampura, Dhaka, Bangladesh",
        },
        "footer.colors.light": {
          backgroundColor: "#ffffff",
          textColor: "#222831",
          mutedTextColor: "#64748b",
          borderColor: "#e5e7eb",
          accentColor: "#f48721",
        },
        "footer.copyrightText": "Copyright © 2026 Pure Mart BD",
        "footer.columns": [
          {
            id: "info",
            title: "Information",
            links: [
              { label: "About Us", href: "/about", target: "_self", visible: true },
              { label: "Contact Us", href: "/contact", target: "_self", visible: true },
              { label: "Terms & Conditions", href: "/terms", target: "_self", visible: true },
              { label: "Privacy Policy", href: "/privacy", target: "_self", visible: true },
            ],
          },
          {
            id: "shop-by",
            title: "Shop By",
            links: [
              { label: "Oil & Ghee", href: "/products?category=oil-ghee", target: "_self", visible: true },
              { label: "Honey", href: "/products?category=honey", target: "_self", visible: true },
              { label: "Dates", href: "/products?category=dates", target: "_self", visible: true },
              { label: "Spices", href: "/products?category=spices", target: "_self", visible: true },
              { label: "Nuts & Seeds", href: "/products?category=nuts-seeds", target: "_self", visible: true },
            ],
          },
          {
            id: "support",
            title: "Support",
            links: [
              { label: "Track Order", href: "/track-order", target: "_self", visible: true },
              { label: "FAQ", href: "/faq", target: "_self", visible: true },
              { label: "Blog", href: "/blog", target: "_self", visible: true },
            ],
          },
          {
            id: "policy",
            title: "Consumer Policy",
            links: [
              { label: "Happy Return", href: "/returns", target: "_self", visible: true },
              { label: "Refund Policy", href: "/returns", target: "_self", visible: true },
              { label: "Pre-Order", href: "/pre-order", target: "_self", visible: true },
            ],
          },
        ],
        "productCard.visibility.cartButtonAlways": true,
        "productCard.visibility.discountChip": true,
        "productCard.visibility.discountChipOnImage": true,
      },
    },
  );
  console.log("✓ Updated Pure Mart BD settings, theme tokens, header & footer");

  // 3. Update StorePages: hide neon announcement bar & publish Pure Mart BD homepage
  await db.collection("storepages").updateOne(
    { key: "group:header" },
    {
      $set: {
        "published.sections": [
          {
            id: "pmbd-header-bar",
            type: "header-bar",
            version: 1,
            visible: true,
            blocks: [],
          },
        ],
        "draft.sections": [
          {
            id: "pmbd-header-bar",
            type: "header-bar",
            version: 1,
            visible: true,
            blocks: [],
          },
        ],
      },
    },
  );

  const homeSections = [
    {
      id: "pmbd-hero",
      type: "slideshow",
      version: 2,
      visible: true,
      settings: { grid: "twoUp", width: "fixed", height: "threeFifths" },
      blocks: [
        {
          id: "pmbd-hero-1",
          type: "cell",
          visible: true,
          settings: {
            kind: "image",
            image: "/pure-mart-bd/banners/hero-honey.svg",
            link: "/products?category=honey",
            alt: "Sundarban Raw Honey — Pure Mart BD",
          },
        },
        {
          id: "pmbd-hero-2",
          type: "cell",
          visible: true,
          settings: {
            kind: "image",
            image: "/pure-mart-bd/banners/hero-gurr.svg",
            link: "/products?category=gurr",
            alt: "Khejuri Patali Gurr — Pure Mart BD",
          },
        },
      ],
    },
    {
      id: "pmbd-categories",
      type: "category-list",
      version: 1,
      visible: true,
      settings: {
        title: "Featured Categories",
        source: "featured",
        limit: 8,
        categoryIds: [],
        variant: "circles",
      },
      blocks: [],
    },
    {
      id: "pmbd-top-selling",
      type: "product-group",
      version: 1,
      visible: true,
      settings: {
        title: "Top Selling Products",
        variant: "centered",
      },
      blocks: [
        { id: "pmbd-tab-1", type: "tab", visible: true, settings: { label: "Best Selling", source: "featured" } },
        { id: "pmbd-tab-2", type: "tab", visible: true, settings: { label: "New Arrivals", source: "latest" } },
        { id: "pmbd-tab-3", type: "tab", visible: true, settings: { label: "Offer Zone", source: "discounted" } },
      ],
    },
    {
      id: "pmbd-brands",
      type: "brand-list",
      version: 2,
      visible: true,
      settings: {
        title: "Our Brands",
        width: "fixed",
        variant: "strip",
      },
      blocks: [],
    },
    {
      id: "pmbd-collections",
      type: "featured-collection",
      version: 1,
      visible: true,
      settings: { title: "" },
      blocks: [
        { id: "pmbd-col-honey", type: "collection", visible: true, settings: { collectionId: String(colMap.get("all-natural-honey")), limit: 5 } },
        { id: "pmbd-col-combos", type: "collection", visible: true, settings: { collectionId: String(colMap.get("exclusive-combo-deals")), limit: 5 } },
        { id: "pmbd-col-dates", type: "collection", visible: true, settings: { collectionId: String(colMap.get("premium-dates")), limit: 5 } },
        { id: "pmbd-col-cooking", type: "collection", visible: true, settings: { collectionId: String(colMap.get("cooking-essentials")), limit: 5 } },
        { id: "pmbd-col-organic", type: "collection", visible: true, settings: { collectionId: String(colMap.get("organic-certified")), limit: 5 } },
      ],
    },
    {
      id: "pmbd-promo-banner",
      type: "promotion-banner",
      version: 1,
      visible: true,
      settings: {
        image: "/pure-mart-bd/banners/promo-shosti.svg",
        heading: "Exclusive Combo Deals",
        subheading: "Save up to 14% on Pure Gawa Ghee, Sundarban Honey & Khejuri Gurr packs.",
        ctaLabel: "Explore Combos",
        link: "/collections/exclusive-combo-deals",
        fullWidth: false,
      },
      blocks: [],
    },
    {
      id: "pmbd-testimonials",
      type: "testimonials",
      version: 1,
      visible: true,
      settings: {
        title: "What Our Customers Say",
      },
      blocks: [
        {
          id: "pmbd-rev-1",
          type: "item",
          visible: true,
          settings: {
            name: "Tariqul Islam",
            role: "Banker, Dhaka",
            quote: "Pure Mart BD's Sundarban Honey and Gawa Ghee feel genuinely pure. Delivery arrived within 24 hours.",
            rating: 5,
          },
        },
        {
          id: "pmbd-rev-2",
          type: "item",
          visible: true,
          settings: {
            name: "Nusrat Jahan",
            role: "Homemaker",
            quote: "খাঁটি ঘি আর খেজুরের গুড়ের মান অসাধারণ! পরিবারের সবাই খুব পছন্দ করেছে।",
            rating: 5,
          },
        },
        {
          id: "pmbd-rev-3",
          type: "item",
          visible: true,
          settings: {
            name: "Mahmudul Hasan",
            role: "Entrepreneur",
            quote: "Ordered the Patali Danadar Combo and Ajwa dates — great packaging and fair pricing.",
            rating: 5,
          },
        },
      ],
    },
  ];

  await db.collection("storepages").updateOne(
    { key: "template:home:default" },
    {
      $set: {
        "published.sections": homeSections,
        "draft.sections": homeSections,
      },
    },
  );
  console.log("✓ Published Pure Mart BD homepage layout");

  await mongoose.disconnect();
  console.log("✅ Pure Mart BD setup complete!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
