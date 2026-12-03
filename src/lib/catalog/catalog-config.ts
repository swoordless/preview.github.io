import type { PhoneModel, ProductCategory } from "./types";

/**
 * Phone models the store supports. Kept as a small curated list so the variant
 * picker stays usable on mobile.
 */
export const PHONE_MODELS: PhoneModel[] = [
  { id: "iphone-18-pro-max", name: "iPhone 18 Pro Max", brand: "Apple", family: "iPhone 18" },
  { id: "iphone-18-pro", name: "iPhone 18 Pro", brand: "Apple", family: "iPhone 18" },
  { id: "iphone-17-air", name: "iPhone 17 Air", brand: "Apple", family: "iPhone 17" },
  { id: "iphone-17-pro-max", name: "iPhone 17 Pro Max", brand: "Apple", family: "iPhone 17" },
  { id: "iphone-17-pro", name: "iPhone 17 Pro", brand: "Apple", family: "iPhone 17" },
  { id: "iphone-17", name: "iPhone 17", brand: "Apple", family: "iPhone 17" },
  { id: "iphone-16-pro-max", name: "iPhone 16 Pro Max", brand: "Apple", family: "iPhone 16" },
  { id: "iphone-16-pro", name: "iPhone 16 Pro", brand: "Apple", family: "iPhone 16" },
  { id: "iphone-16-plus", name: "iPhone 16 Plus", brand: "Apple", family: "iPhone 16" },
  { id: "iphone-16", name: "iPhone 16", brand: "Apple", family: "iPhone 16" },
  { id: "iphone-15-pro-max", name: "iPhone 15 Pro Max", brand: "Apple", family: "iPhone 15" },
  { id: "iphone-15-pro", name: "iPhone 15 Pro", brand: "Apple", family: "iPhone 15" },
  { id: "iphone-15-plus", name: "iPhone 15 Plus", brand: "Apple", family: "iPhone 15" },
  { id: "iphone-15", name: "iPhone 15", brand: "Apple", family: "iPhone 15" },
  { id: "iphone-14-pro-max", name: "iPhone 14 Pro Max", brand: "Apple", family: "iPhone 14" },
  { id: "iphone-14-pro", name: "iPhone 14 Pro", brand: "Apple", family: "iPhone 14" },
  { id: "iphone-14-plus", name: "iPhone 14 Plus", brand: "Apple", family: "iPhone 14" },
  { id: "iphone-14", name: "iPhone 14", brand: "Apple", family: "iPhone 14" },
  { id: "iphone-13-pro-max", name: "iPhone 13 Pro Max", brand: "Apple", family: "iPhone 13" },
  { id: "iphone-13-pro", name: "iPhone 13 Pro", brand: "Apple", family: "iPhone 13" },
  { id: "iphone-13", name: "iPhone 13", brand: "Apple", family: "iPhone 13" },
  { id: "iphone-13-mini", name: "iPhone 13 Mini", brand: "Apple", family: "iPhone 13" },
  { id: "iphone-12-pro-max", name: "iPhone 12 Pro Max", brand: "Apple", family: "iPhone 12" },
  { id: "iphone-12-pro", name: "iPhone 12 Pro", brand: "Apple", family: "iPhone 12" },
  { id: "iphone-12", name: "iPhone 12", brand: "Apple", family: "iPhone 12" },
  { id: "iphone-12-mini", name: "iPhone 12 Mini", brand: "Apple", family: "iPhone 12" },
  { id: "iphone-11-pro-max", name: "iPhone 11 Pro Max", brand: "Apple", family: "iPhone 11" },
  { id: "iphone-11-pro", name: "iPhone 11 Pro", brand: "Apple", family: "iPhone 11" },
  { id: "iphone-11", name: "iPhone 11", brand: "Apple", family: "iPhone 11" },
  { id: "iphone-xr", name: "iPhone XR", brand: "Apple", family: "iPhone X" },
  { id: "iphone-xs-max", name: "iPhone XS MAX", brand: "Apple", family: "iPhone X" },
  { id: "iphone-xs", name: "iPhone XS", brand: "Apple", family: "iPhone X" },
  { id: "iphone-x", name: "iPhone X", brand: "Apple", family: "iPhone X" },
  { id: "iphone-8-plus", name: "iPhone 8 Plus", brand: "Apple", family: "iPhone 8" },
  { id: "iphone-8", name: "iPhone 8", brand: "Apple", family: "iPhone 8" },
  { id: "galaxy-s26-ultra", name: "Samsung Galaxy S26 Ultra", brand: "Samsung", family: "Galaxy S26" },
  { id: "galaxy-s26-plus", name: "Samsung Galaxy S26 Plus", brand: "Samsung", family: "Galaxy S26" },
  { id: "galaxy-s26", name: "Samsung Galaxy S26", brand: "Samsung", family: "Galaxy S26" },
  { id: "galaxy-s25-ultra", name: "Samsung Galaxy S25 Ultra", brand: "Samsung", family: "Galaxy S25" },
  { id: "galaxy-s25-plus", name: "Samsung Galaxy S25 Plus", brand: "Samsung", family: "Galaxy S25" },
  { id: "galaxy-s25", name: "Samsung Galaxy S25", brand: "Samsung", family: "Galaxy S25" },
  { id: "galaxy-s24-ultra", name: "Samsung Galaxy S24 Ultra", brand: "Samsung", family: "Galaxy S24" },
  { id: "galaxy-s24-plus", name: "Samsung Galaxy S24 Plus", brand: "Samsung", family: "Galaxy S24" },
  { id: "galaxy-s24", name: "Samsung Galaxy S24", brand: "Samsung", family: "Galaxy S24" },
  { id: "galaxy-s23-ultra", name: "Samsung Galaxy S23 Ultra", brand: "Samsung", family: "Galaxy S23" },
  { id: "galaxy-s23-plus", name: "Samsung Galaxy S23 Plus", brand: "Samsung", family: "Galaxy S23" },
  { id: "galaxy-s23", name: "Samsung Galaxy S23", brand: "Samsung", family: "Galaxy S23" },
  { id: "galaxy-s22-ultra", name: "Samsung Galaxy S22 Ultra", brand: "Samsung", family: "Galaxy S22" },
  { id: "galaxy-s22-plus", name: "Samsung Galaxy S22 Plus", brand: "Samsung", family: "Galaxy S22" },
  { id: "galaxy-s22", name: "Samsung Galaxy S22", brand: "Samsung", family: "Galaxy S22" },
  { id: "galaxy-s21-fe", name: "Samsung Galaxy S21 FE", brand: "Samsung", family: "Galaxy S21" },
  { id: "galaxy-s21-ultra", name: "Samsung Galaxy S21 Ultra", brand: "Samsung", family: "Galaxy S21" },
  { id: "galaxy-s21-plus", name: "Samsung Galaxy S21 Plus", brand: "Samsung", family: "Galaxy S21" },
  { id: "galaxy-s21", name: "Samsung Galaxy S21", brand: "Samsung", family: "Galaxy S21" },
  { id: "galaxy-s20-fe", name: "Samsung Galaxy S20 FE", brand: "Samsung", family: "Galaxy S20" },
  { id: "galaxy-s20-ultra", name: "Samsung Galaxy S20 Ultra", brand: "Samsung", family: "Galaxy S20" },
  { id: "galaxy-s20-plus", name: "Samsung Galaxy S20+", brand: "Samsung", family: "Galaxy S20" },
  { id: "galaxy-s20", name: "Samsung Galaxy S20", brand: "Samsung", family: "Galaxy S20" },
];

export const PHONE_MODEL_IDS = PHONE_MODELS.map((model) => model.id);

export function getPhoneModel(id: string): PhoneModel | undefined {
  return PHONE_MODELS.find((model) => model.id === id);
}

/** Grouped for the variant picker (Apple / Samsung). */
export function groupPhoneModelsByBrand(): Array<{
  brand: PhoneModel["brand"];
  models: PhoneModel[];
}> {
  const brands: PhoneModel["brand"][] = ["Apple", "Samsung"];
  return brands.map((brand) => ({
    brand,
    models: PHONE_MODELS.filter((model) => model.brand === brand),
  }));
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    slug: "minimal",
    name: "Minimal",
    description: "Quiet colour fields, clean edges, nothing extra.",
  },
  {
    slug: "art",
    name: "Art",
    description: "Gallery-grade prints for the object you hold most.",
  },
  {
    slug: "nature",
    name: "Nature",
    description: "Botanical and landscape studies, pressed into polycarbonate.",
  },
  {
    slug: "texture",
    name: "Texture",
    description: "Stone, linen and grain — surfaces that invite touch.",
  },
  {
    slug: "clear",
    name: "Clear",
    description: "Unobstructed. The device, exactly as designed.",
  },
];

export function getCategory(slug: string): ProductCategory | undefined {
  return PRODUCT_CATEGORIES.find((category) => category.slug === slug);
}
