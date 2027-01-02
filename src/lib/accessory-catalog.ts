import researchCatalog from "@/lib/research-catalog.json";
import { alternatesFor } from "@/lib/affiliate/alternate-offers";

export type SellerOffer = {
  id: string;
  seller: string;
  url: string;
  kind: "product" | "search";
  priceUsd?: number | null;
  checkedOn?: string;
  showAsPlainLink?: boolean;
  programId?: string;
  sourceUrl?: string;
};

export type TruckId = "tacoma" | "4runner";

export type CategoryId =
  | "sliders"
  | "racks"
  | "lift"
  | "tires"
  | "wheels"
  | "skids"
  | "bumpers"
  | "lighting"
  | "grille"
  | "bed"
  | "interior";

export type BedLength = "5" | "6";
export type Kdss = "yes" | "no";

export type VehicleSettings = {
  bedLength: BedLength | null;
  kdss: Kdss | null;
  tireSize: string | null;
};

export type CatalogProduct = {
  id: string;
  category: CategoryId;
  subcategory: string | null;
  brand: string;
  name: string;
  vehicles: TruckId[];
  shopUrl: string;
  offers: SellerOffer[];
  imageUrl: string | null;
  sourceUrls: string[];
  checkedOn: string;
  listPrice: number | null;
  priceMin: number | null;
  priceMax: number | null;
  priceNote: string | null;
  priceUnit: string | null;
  rating: number | null;
  reviewCount: number | null;
  ratingNote: string | null;
  reviewSummary: string[];
  fitmentNotes: string[];
  installDifficulty: string | null;
  popular: boolean;
  years: Partial<Record<TruckId, { from: number; to: number }>>;
  bedLength: BedLength | "either" | null;
  chooseBedWhenOrdering: boolean;
  kdss: Kdss | "either" | "check" | null;
  tireSizes: string[] | null;
  wheelDiameters: number[] | null;
  boltPattern: string | null;
  offset: string | null;
};

export const CATALOG_CHECKED_ON = "2027-01-02";

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "sliders", label: "Rock sliders" },
  { id: "racks", label: "Roof racks" },
  { id: "lift", label: "Lift and suspension" },
  { id: "tires", label: "Tires" },
  { id: "wheels", label: "Wheels" },
  { id: "skids", label: "Skid plates" },
  { id: "bumpers", label: "Bumpers" },
  { id: "lighting", label: "Lighting" },
  { id: "grille", label: "Grille and trim" },
  { id: "bed", label: "Bed" },
  { id: "interior", label: "Interior and audio" },
];

const TACOMA_LABEL = "2016 Toyota Tacoma";
const RUNNER_LABEL = "2023 Toyota 4Runner TRD Off-Road Premium";
const TACOMA_YEARS = { tacoma: { from: 2016, to: 2023 } };
const RUNNER_YEARS = { "4runner": { from: 2010, to: 2024 } };

const CATEGORY_BY_LABEL: Record<string, CategoryId> = {
  "Rock sliders": "sliders",
  "Roof racks": "racks",
  Lighting: "lighting",
  Wheels: "wheels",
  Tires: "tires",
  "Suspension/lift": "lift",
  "Skid plates": "skids",
  Bumpers: "bumpers",
  Bed: "bed",
  "Interior/Audio": "interior",
  "Grille/trim": "grille",
};

const CHOOSE_BED_IDS = new Set([
  "rs-westcott-tacoma",
  "rs-cbi-overland-tacoma",
  "rs-cali-raised-step-tacoma",
  "bd-bakflip-mx4",
  "bd-extang-trifecta",
  "bd-sherpa-pak-bed-rack",
  "bd-westcott-bed-rack",
  "bd-cali-bed-rack",
  "bd-front-runner-pro-bed-rack",
]);

type ResearchPrice = number | { min: number; max: number; note?: string } | null;

type ResearchProduct = {
  id: string;
  vehicles: string[];
  fitmentNote: string;
  category: string;
  subcategory: string | null;
  brand: string;
  productName: string;
  listPriceUsd: ResearchPrice;
  priceUnit?: string | null;
  priceNote?: string | null;
  rating: number | null;
  reviewCount: number | null;
  ratingNote?: string | null;
  reviewThemes: string[];
  installDifficulty: string | null;
  flags: { bedLength: "5ft" | "6ft" | null; kdss: "required" | "incompatible" | "either" | null };
  productUrl: string;
  imageUrl: string | null;
  sourceUrls: string[];
  sizes: string[] | null;
  boltPattern: string | null;
  offset: string | null;
};

function sellerFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host;
  } catch {
    return "seller";
  }
}

function truckIds(vehicles: string[]): TruckId[] {
  const ids: TruckId[] = [];
  if (vehicles.includes(TACOMA_LABEL)) ids.push("tacoma");
  if (vehicles.includes(RUNNER_LABEL)) ids.push("4runner");
  return ids;
}

function yearsFor(vehicles: TruckId[]): CatalogProduct["years"] {
  const years: CatalogProduct["years"] = {};
  if (vehicles.includes("tacoma")) years.tacoma = TACOMA_YEARS.tacoma;
  if (vehicles.includes("4runner")) years["4runner"] = RUNNER_YEARS["4runner"];
  return years;
}

function priceFields(price: ResearchPrice, priceNote: string | null | undefined, priceUnit: string | null | undefined) {
  if (typeof price === "number") {
    return { listPrice: price, priceMin: price, priceMax: price, priceNote: priceNote ?? null, priceUnit: priceUnit ?? null };
  }
  if (price && typeof price === "object") {
    return {
      listPrice: price.min === price.max ? price.min : null,
      priceMin: price.min,
      priceMax: price.max,
      priceNote: [price.note, priceNote].filter(Boolean).join(" ") || null,
      priceUnit: priceUnit ?? null,
    };
  }
  return { listPrice: null, priceMin: null, priceMax: null, priceNote: priceNote ?? null, priceUnit: priceUnit ?? null };
}

function bedFlag(value: ResearchProduct["flags"]["bedLength"]): CatalogProduct["bedLength"] {
  if (value === "5ft") return "5";
  if (value === "6ft") return "6";
  return null;
}

function kdssFlag(value: ResearchProduct["flags"]["kdss"]): CatalogProduct["kdss"] {
  if (value === "required") return "yes";
  if (value === "incompatible") return "no";
  if (value === "either") return "either";
  return null;
}

function wheelDiameters(sizes: string[] | null, category: CategoryId): number[] | null {
  if (category !== "wheels" || !sizes) return null;
  const diameters = sizes
    .map((size) => {
      const match = size.match(/(\d{2})\s*x/i) ?? size.match(/R(\d{2})/);
      return match ? Number(match[1]) : null;
    })
    .filter((value): value is number => value !== null);
  return diameters.length ? [...new Set(diameters)] : null;
}

function mapProduct(raw: ResearchProduct): CatalogProduct {
  const vehicles = truckIds(raw.vehicles);
  const category = CATEGORY_BY_LABEL[raw.category];
  if (!category) throw new Error(`Unknown catalog category: ${raw.category}`);
  const prices = priceFields(raw.listPriceUsd, raw.priceNote, raw.priceUnit);
  const reviewCount = raw.reviewCount && raw.reviewCount > 0 ? raw.reviewCount : null;
  return {
    id: raw.id,
    category,
    subcategory: raw.subcategory,
    brand: raw.brand,
    name: raw.productName,
    vehicles,
    shopUrl: raw.productUrl,
    offers: [
      {
        id: "primary",
        seller: sellerFromUrl(raw.productUrl),
        url: raw.productUrl,
        kind: "product",
      },
      ...alternatesFor(raw.id, raw.brand, raw.productName),
    ],
    imageUrl: raw.imageUrl,
    sourceUrls: raw.sourceUrls,
    checkedOn: CATALOG_CHECKED_ON,
    ...prices,
    rating: raw.rating,
    reviewCount,
    ratingNote: raw.ratingNote ?? null,
    reviewSummary: raw.reviewThemes.length ? raw.reviewThemes : [raw.fitmentNote],
    fitmentNotes: [raw.fitmentNote],
    installDifficulty: raw.installDifficulty,
    popular: raw.rating !== null,
    years: yearsFor(vehicles),
    bedLength: bedFlag(raw.flags.bedLength),
    chooseBedWhenOrdering: CHOOSE_BED_IDS.has(raw.id),
    kdss: kdssFlag(raw.flags.kdss),
    tireSizes: raw.sizes,
    wheelDiameters: wheelDiameters(raw.sizes, category),
    boltPattern: raw.boltPattern,
    offset: raw.offset,
  };
}

export const CATALOG: CatalogProduct[] = (researchCatalog as ResearchProduct[]).map(mapProduct);

export const TIRE_SIZE_CHOICES = [
  ...new Set(CATALOG.flatMap((product) => product.tireSizes ?? [])),
].sort();

export function isTruckId(id: string): id is TruckId {
  return id === "tacoma" || id === "4runner";
}

export function productById(id: string): CatalogProduct | undefined {
  return CATALOG.find((item) => item.id === id);
}

export function categoryLabel(id: CategoryId): string {
  return CATEGORIES.find((item) => item.id === id)?.label ?? id;
}

export function formatMoney(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatRating(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

export function catalogPriceLabel(product: CatalogProduct): string {
  const unit = product.priceUnit ? ` ${product.priceUnit}` : "";
  if (product.priceMin !== null && product.priceMax !== null && product.priceMin !== product.priceMax) {
    return `${formatMoney(product.priceMin)} – ${formatMoney(product.priceMax)}${unit}`;
  }
  if (product.listPrice !== null) return `${formatMoney(product.listPrice)}${unit}`;
  if (product.priceMin !== null) return `From ${formatMoney(product.priceMin)}${unit}`;
  return "Price not listed";
}

export function ratingLabel(product: CatalogProduct): string | null {
  if (product.rating !== null && product.reviewCount !== null) {
    return `${formatRating(product.rating)} stars · ${product.reviewCount} reviews`;
  }
  if (product.rating !== null) return `${formatRating(product.rating)} stars`;
  if (product.reviewCount !== null) return `${product.reviewCount} reviews`;
  return null;
}

export function wheelFitLabel(product: CatalogProduct, vehicleId: string): string | null {
  if (product.category !== "wheels") return null;
  const pattern = product.boltPattern ?? "6x5.5";
  const offset =
    product.id === "wh-scs-f5" && vehicleId === "tacoma" ? "-10 mm" : product.offset;
  return offset ? `${pattern} · offset ${offset}` : pattern;
}

export function sortPrice(product: CatalogProduct): number {
  return product.listPrice ?? product.priceMin ?? Number.POSITIVE_INFINITY;
}

export function wheelDiameterFromTire(size: string): number | null {
  const metric = size.toUpperCase().match(/R(\d{2})$/);
  return metric ? Number(metric[1]) : null;
}

export type FitContext = {
  vehicleId: string;
  year: number;
  settings: VehicleSettings;
};

export function settingPrompt(vehicleId: string, category: CategoryId, settings: VehicleSettings): string | null {
  if (vehicleId === "tacoma" && settings.bedLength === null && (category === "bed" || category === "sliders" || category === "skids")) {
    return "Set the Tacoma bed length, 5 ft or 6 ft, to see parts made for one bed length.";
  }
  if (vehicleId === "4runner" && settings.kdss === null && (category === "sliders" || category === "skids" || category === "lift")) {
    return "Set whether this 4Runner has KDSS to see parts that depend on it.";
  }
  return null;
}

export function bedOrderNote(product: CatalogProduct, settings: VehicleSettings): string | null {
  if (product.chooseBedWhenOrdering && settings.bedLength === null) return "Pick your bed length when ordering.";
  return null;
}

export function productVisible(product: CatalogProduct, ctx: FitContext): boolean {
  if (!isTruckId(ctx.vehicleId)) return false;
  if (!product.vehicles.includes(ctx.vehicleId)) return false;
  const years = product.years[ctx.vehicleId];
  if (years && (ctx.year < years.from || ctx.year > years.to)) return false;

  if (product.bedLength === "5" || product.bedLength === "6") {
    if (ctx.settings.bedLength === null) return false;
    if (product.bedLength !== ctx.settings.bedLength) return false;
  }

  if (product.kdss === "yes" || product.kdss === "no") {
    if (ctx.settings.kdss === null) return false;
    if (product.kdss !== ctx.settings.kdss) return false;
  }

  if (product.category === "tires" && ctx.settings.tireSize && product.tireSizes) {
    if (!product.tireSizes.includes(ctx.settings.tireSize)) return false;
  }

  return true;
}

export function fitsTruck(product: CatalogProduct, ctx: FitContext): boolean {
  return productVisible(product, ctx);
}

export function productsFor(ctx: FitContext, category?: CategoryId): CatalogProduct[] {
  return CATALOG.filter((product) => productVisible(product, ctx) && (!category || product.category === category));
}

export function categoryCounts(vehicleId: TruckId): { category: CategoryId; label: string; count: number }[] {
  return CATEGORIES.map((category) => ({
    category: category.id,
    label: category.label,
    count: CATALOG.filter((product) => product.vehicles.includes(vehicleId) && product.category === category.id).length,
  })).filter((row) => row.count > 0);
}
