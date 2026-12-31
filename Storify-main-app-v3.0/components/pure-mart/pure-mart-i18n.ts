"use client";

import { useLocale } from "next-intl";

export const PURE_MART_BN_NAV_LABELS: Record<string, string> = {
  Combos: "কম্বো",
  Honey: "মধু",
  "Oil & Ghee": "তেল ও ঘি",
  Gurr: "গুড়",
  Dates: "খেজুর",
  Spices: "মসলা",
  "Nuts & Seeds": "বাদাম ও বীজ",
  Beverage: "পানীয়",
  Rice: "চাল",
  "Flours & Lentils": "আটা ও ডাল",
  Certified: "সার্টিফাইড",
  Pickle: "আচার",
  "Offer Zone": "অফার জোন",
  Brands: "ব্র্যান্ডস",
  "Sundarban Honey": "সুন্দরবনের মধু",
  "Black Seed Honey": "কালোজিরা মধু",
  "Litchi & Mustard Honey": "লিচু ও সরিষা মধু",
  "Mustard Oil": "সরিষার তেল",
  "Deshi Gawa Ghee": "দেশি গাওয়া ঘি",
  "Extra Virgin Olive Oil": "এক্সট্রা ভার্জিন অলিভ অয়েল",
  "Khejur Gurr": "খেজুরের গুড়",
  "Patali Gurr": "পাটালি গুড়",
  "Ajwa Dates": "আজওয়া খেজুর",
  "Medjool & Mabroom": "মেডজুল ও মাবরুম",
  "Mariyam Dates": "মরিয়ম খেজুর",
  "Turmeric & Chili": "হলুদ ও মরিচ",
  "Whole Spices": "আস্ত মসলা",
  "Chia & Flax Seeds": "চিয়া ও তিসি বীজ",
  "Cashew & Almond": "কাজু ও কাঠবাদাম",
  "Pure & Natural": "খাঁটি ও প্রাকৃতিক",
};

export function translatePureMartLabel(label: string, locale: string): string {
  if (locale !== "bn") return label;
  return PURE_MART_BN_NAV_LABELS[label] ?? label;
}

export function usePureMartLocale() {
  const locale = useLocale();
  const isBn = locale === "bn";
  return {
    locale,
    isBn,
    tr: (en: string, bn: string) => (isBn ? bn : en),
    navLabel: (label: string) => (isBn ? PURE_MART_BN_NAV_LABELS[label] ?? label : label),
  };
}
