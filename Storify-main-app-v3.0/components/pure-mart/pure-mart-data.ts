export interface PureMartNavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

export const PURE_MART_NAV: PureMartNavItem[] = [
  { label: "Offer Zone", href: "/collections/offer-zone" },
  { label: "Combos", href: "/collections/exclusive-combo-deals" },
  {
    label: "Honey",
    href: "/products?category=honey",
    children: [
      { label: "Sundarban Honey", href: "/products/sundarban-honey-1kg" },
      { label: "Black Seed Honey", href: "/products/black-seed-honey-1kg" },
      { label: "Lychee Flower Honey", href: "/products/lychee-flower-honey-1kg" },
      { label: "Honeycomb", href: "/products/honey-with-comb-500g" },
      { label: "Sachet Box", href: "/products/sundarban-honey-sachet-box" },
      { label: "Honey Nuts", href: "/products/honey-nuts-800g" },
    ],
  },
  { label: "Oil & Ghee", href: "/products?category=oil-ghee" },
  { label: "Gurr", href: "/products?category=gurr" },
  {
    label: "Dates",
    href: "/products?category=dates",
    children: [
      { label: "Ajwa Dates", href: "/products/ajwa-dates-1kg" },
      { label: "Egyptian Medjool", href: "/products/egyptian-medjool-1kg" },
      { label: "Safawi / Kalmi", href: "/products/safawi-kalmi-dates-500g" },
    ],
  },
  {
    label: "Spices",
    href: "/products?category=spices",
    children: [
      { label: "Cumin (Jira) Powder", href: "/products/cumin-jira-powder-500g" },
      { label: "Shahi Masala Combo", href: "/products/shahi-masala-combo" },
      { label: "Whole Panch Foron", href: "/products/panch-foron-50g" },
    ],
  },
  {
    label: "Nuts & Seeds",
    href: "/products?category=nuts-seeds",
    children: [
      { label: "Cashew Nuts 1kg", href: "/products/cashew-nuts-1kg" },
      { label: "Honey Nuts 800gm", href: "/products/honey-nuts-800g" },
    ],
  },
  { label: "Beverage", href: "/products?category=beverage" },
  { label: "Rice", href: "/products?category=rice" },
  { label: "Flours & Lentils", href: "/products?category=flours-lentils" },
  { label: "Certified", href: "/products?category=organic-certified" },
  { label: "Pickle", href: "/products?category=pickle" },
  { label: "Brands", href: "/brands" },
];

export const HERO_DESKTOP_SLIDES = [
  {
    image: "/pure-mart-bd/banners/hero-honey.jpg",
    href: "/products?category=honey",
    alt: "Pure Mart BD Sundarban Raw Honey",
    badge: "100% Pure & Lab Tested",
    title: "সুন্দরবনের খাঁটি প্রাকৃতিক মধু",
    subtitle: "কালোজিরা, লিচু ফুল ও খলিশা ফুলের অরিজিনাল মধু — সরাসরি আপনার ঘরে",
    cta: "অর্ডার করুন এখনি",
  },
  {
    image: "/pure-mart-bd/banners/hero-oil.jpg",
    href: "/products?category=oil-ghee",
    alt: "Pure Mart BD Cold Pressed Mustard Oil & Gawa Ghee",
    badge: "Cold-Pressed Collection",
    title: "ঘানি ভাঙা দেশি সরিষার তেল ও গাওয়া ঘি",
    subtitle: "কোনো ভেজাল বা কেমিক্যাল ছাড়াই শতভাগ খাঁটি ও স্বাস্থ্যসম্মত",
    cta: "সবগুলো দেখুন",
  },
  {
    image: "/pure-mart-bd/banners/promo-puremart.jpg",
    href: "/products?category=spices",
    alt: "Pure Mart BD Organic Spices & Pantry Essentials",
    badge: "Pure Mart BD Flagship",
    title: "খাঁটি মসলা ও অর্গানিক গ্রোসারি",
    subtitle: "বাছাইকৃত সেরা মানের দেশি ও আমদানিকৃত খাঁটি খাদ্যপণ্য",
    cta: "শপিং শুরু করুন",
  },
];

export const HERO_MOBILE_SLIDES = HERO_DESKTOP_SLIDES;

export const HERO_SIDE_PROMO = {
  image: "/pure-mart-bd/banners/side-promo.jpg",
  href: "/products?category=dates",
  alt: "Pure Mart BD Medjool & Ajwa Dates Collection",
  badge: "Special Offer",
  title: "প্রিমিয়াম খেজুর ও উইন্টার কম্বো",
  subtitle: "ফ্রেশ স্টক • সারাদেশে দ্রুত হোম ডেলিভারি",
  cta: "প্রি-অর্ডার করুন",
};

export const PROMO_MOBILE_BANNER = {
  image: "/pure-mart-bd/banners/promo-puremart.svg",
  href: "/brands",
  alt: "Pure Mart BD 100% Pure & Lab-Tested Organic Foods",
};

export const FEATURED_CATEGORIES_DATA = [
  { name: "Organic", slug: "organic-certified", image: "https://cdn.ghorerbazar.com/category_images/HJOrw1774766749.png" },
  { name: "Gurr", slug: "gurr", image: "https://cdn.ghorerbazar.com/category_images/i1dSW1796879666.jpeg" },
  { name: "Honey", slug: "honey", image: "https://cdn.ghorerbazar.com/category_images/KbWCe1774766391.png" },
  { name: "Dates", slug: "dates", image: "https://cdn.ghorerbazar.com/category_images/wgCR01774766402.png" },
  { name: "Spices", slug: "spices", image: "https://cdn.ghorerbazar.com/category_images/hXyU71774766413.png" },
  { name: "Nuts & Seeds", slug: "nuts-seeds", image: "https://cdn.ghorerbazar.com/category_images/5u39t1774766425.png" },
  { name: "Beverage", slug: "beverage", image: "https://cdn.ghorerbazar.com/category_images/AZG2N1774766442.png" },
  { name: "Rice", slug: "rice", image: "https://cdn.ghorerbazar.com/category_images/Emr6I1774766667.png" },
  { name: "Flours & Lentils", slug: "flours-lentils", image: "https://cdn.ghorerbazar.com/category_images/Lo11M1774766468.png" },
  { name: "Functional Food", slug: "organic-certified", image: "https://cdn.ghorerbazar.com/category_images/JxBh61774766494.png" },
];

export const OUR_BRANDS_DATA = [
  { name: "Pure Mart BD", slug: "pure-mart-bd", image: "/pure-mart-bd/brands/pure-mart-bd.svg" },
  { name: "Sundarban Gold", slug: "sundarban-gold", image: "/pure-mart-bd/brands/sundarban-gold.svg" },
  { name: "Glarvest", slug: "glarvest", image: "/pure-mart-bd/brands/glarvest.svg" },
  { name: "Karkuma", slug: "karkuma", image: "/pure-mart-bd/brands/karkuma.svg" },
  { name: "Khejuri", slug: "khejuri", image: "/pure-mart-bd/brands/khejuri.svg" },
  { name: "Shosti Food", slug: "shosti-food", image: "/pure-mart-bd/brands/shosti-food.svg" },
];

export const TESTIMONIALS_DATA = [
  {
    name: "Shahriar Khan Abir",
    role: "Service Holder",
    quote: "Pure Mart BD's Sundarban Honey and Gawa Ghee feel genuinely pure. Delivery arrived on time and packaging was solid.",
    avatar: "https://cdn.ghorerbazar.com/testimonial/7XD7v1758183150.jpg",
    rating: 5,
  },
  {
    name: "Fariha Akter Tumpa",
    role: "Entrepreneur",
    quote: "খাঁটি ঘি আর খেজুরের গুড়ের মান অসাধারণ! পরিবারের সবাই খুব পছন্দ করেছে, আবার অর্ডার করবো।",
    avatar: "https://cdn.ghorerbazar.com/testimonial/PZDyt1758183005.jpg",
    rating: 5,
  },
  {
    name: "Ayesha Khan",
    role: "Banker",
    quote: "Ordered the Patali Danadar Combo and Ajwa dates — great quality, fair pricing, and very responsive support.",
    avatar: "https://cdn.ghorerbazar.com/testimonial/0Jti61758182944.png",
    rating: 5,
  },
  {
    name: "Sultana Yesmin",
    role: "Housewife",
    quote: "সরিষার তেল আর মধুর গুণগত মান সত্যিই প্রশংসনীয়। নিয়মিত এখান থেকেই বাজার করি।",
    avatar: "https://cdn.ghorerbazar.com/testimonial/3qPit1758182893.jpg",
    rating: 5,
  },
];
