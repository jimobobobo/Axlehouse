import {
  CATALOG,
  isTruckId,
  productById,
  type BedLength,
  type CatalogProduct,
  type Kdss,
  type VehicleSettings,
} from "@/lib/accessory-catalog";
import { fleet, startingMods, type Mods } from "@/lib/fleet";

export type InstalledPart = {
  id: string;
  productId: string;
  label: string;
  brand: string;
  custom: boolean;
  installedOn: string;
  pricePaid: number | null;
  shop: string;
  documentId: string | null;
};

export type AccessoryStore = {
  installed: Record<string, InstalledPart[]>;
  settings: Record<string, VehicleSettings>;
  seeded: Record<string, boolean>;
  seedVersion: number;
};

export const ACCESSORY_SEED_VERSION = 5;

export const CUSTOM_TACOMA_SLIDERS = "custom-taco-tube-sliders";
export const CUSTOM_TACOMA_WHEELS = "custom-taco-black-wheels";
export const CUSTOM_4RUNNER_SLIDERS = "custom-4r-step-sliders";
export const CUSTOM_4RUNNER_WHEELS = "custom-4r-trd-wheels";
export const CUSTOM_ELANTRA_BRACE = "custom-elantra-rear-strut-brace";

export const EMPTY_SETTINGS: VehicleSettings = {
  bedLength: null,
  kdss: null,
  tireSize: null,
};

const STARTING: Record<string, { productId: string; label: string; custom?: boolean }[]> = {
  tacoma: [
    { productId: CUSTOM_TACOMA_SLIDERS, label: "Tube rock sliders, Rhino Liner bedliner coating", custom: true },
    { productId: "su-bilstein-5100-tacoma", label: "Bilstein 5100, 2 inch lift, Eibach springs" },
    { productId: "ti-baja-boss-at", label: "Mickey Thompson Baja Boss A/T tires" },
    { productId: CUSTOM_TACOMA_WHEELS, label: "Black wheels", custom: true },
    { productId: "gr-trd-pro-style-tacoma", label: "TRD Pro-style grille" },
  ],
  "4runner": [
    { productId: CUSTOM_4RUNNER_SLIDERS, label: "Step-style rock sliders", custom: true },
    { productId: CUSTOM_4RUNNER_WHEELS, label: "TRD Off-Road 17-inch wheels", custom: true },
    { productId: "sk-trd-front-4runner", label: "TRD front skid plate" },
    { productId: "ti-wildpeak-at4w", label: "Falken Wildpeak A/T4W" },
  ],
  elantra: [{ productId: CUSTOM_ELANTRA_BRACE, label: "Rear strut brace (red)", custom: true }],
};

export function emptyAccessoryStore(): AccessoryStore {
  return { installed: {}, settings: {}, seeded: {}, seedVersion: 0 };
}

export function startingInstalled(vehicleId: string): InstalledPart[] {
  return (STARTING[vehicleId] ?? []).map((item, index) => ({
    id: `start-${vehicleId}-${index}`,
    productId: item.productId,
    label: item.label,
    brand: "",
    custom: item.custom === true,
    installedOn: "",
    pricePaid: null,
    shop: "",
    documentId: null,
  }));
}

export function settingsFor(store: AccessoryStore, vehicleId: string): VehicleSettings {
  return { ...EMPTY_SETTINGS, ...(store.settings[vehicleId] ?? {}) };
}

export function installedFor(store: AccessoryStore, vehicleId: string): InstalledPart[] {
  return store.installed[vehicleId] ?? [];
}

export function tubeSliderProductInstalled(parts: InstalledPart[]): boolean {
  return parts.some((part) => {
    const product = productById(part.productId);
    if (!product || product.category !== "sliders") return false;
    const text = `${product.name} ${product.fitmentNotes.join(" ")} ${product.reviewSummary.join(" ")}`.toLowerCase();
    return text.includes("tube slider");
  });
}

export function isCustomInstalledPart(part: InstalledPart): boolean {
  return part.custom || part.productId.startsWith("custom-");
}

export function isRockerPart(part: InstalledPart): boolean {
  const product = productById(part.productId);
  if (product) return product.category === "sliders";
  return (
    part.productId === CUSTOM_TACOMA_SLIDERS ||
    part.productId === CUSTOM_4RUNNER_SLIDERS ||
    /slider|running board|rock rail/i.test(part.label) ||
    part.productId.includes("slider") ||
    part.productId === "legacy-4runner-armor"
  );
}

export function currentRocker(parts: InstalledPart[]): InstalledPart | undefined {
  return parts.find(isRockerPart);
}

export function withInstalledPart(parts: InstalledPart[], part: InstalledPart): InstalledPart[] {
  const withoutSame = parts.filter((item) => item.productId !== part.productId);
  const next = isRockerPart(part) ? withoutSame.filter((item) => !isRockerPart(item)) : withoutSame;
  return [...next, part];
}

function oneRocker(parts: InstalledPart[]): InstalledPart[] {
  const rockers = parts.filter(isRockerPart);
  if (rockers.length <= 1) return parts;
  const keep = rockers[rockers.length - 1]!;
  return parts.filter((part) => !isRockerPart(part) || part.id === keep.id);
}

export function installedLabels(parts: InstalledPart[]): string[] {
  return parts.map((part) => (part.brand.trim() ? `${part.label} · ${part.brand.trim()}` : part.label));
}

export function ownersPaid(partsByVehicle: Record<string, InstalledPart[]>, productId: string): number | null {
  const prices: number[] = [];
  for (const parts of Object.values(partsByVehicle)) {
    for (const part of parts) {
      if (part.productId === productId && typeof part.pricePaid === "number" && Number.isFinite(part.pricePaid)) {
        prices.push(part.pricePaid);
      }
    }
  }
  if (prices.length === 0) return null;
  return prices.reduce((sum, value) => sum + value, 0) / prices.length;
}

export function newInstallId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `part-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readSettings(raw: unknown): VehicleSettings {
  if (!raw || typeof raw !== "object") return { ...EMPTY_SETTINGS };
  const data = raw as Record<string, unknown>;
  const bed = data.bedLength === "5" || data.bedLength === "6" ? data.bedLength : null;
  const kdss = data.kdss === "yes" || data.kdss === "no" ? data.kdss : null;
  const tireSize = typeof data.tireSize === "string" && data.tireSize.trim() ? data.tireSize.trim() : null;
  return { bedLength: bed, kdss, tireSize };
}

function readPart(raw: unknown): InstalledPart | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.id !== "string" || typeof data.productId !== "string" || typeof data.label !== "string") return null;
  const price = data.pricePaid === null || data.pricePaid === undefined ? null : Number(data.pricePaid);
  return {
    id: data.id,
    productId: data.productId,
    label: data.label,
    brand: typeof data.brand === "string" ? data.brand : "",
    custom: data.custom === true || data.productId.startsWith("custom-"),
    installedOn: typeof data.installedOn === "string" ? data.installedOn : "",
    pricePaid: price !== null && Number.isFinite(price) && price >= 0 ? price : null,
    shop: typeof data.shop === "string" ? data.shop : "",
    documentId: typeof data.documentId === "string" && data.documentId ? data.documentId : null,
  };
}

export function parseAccessoryStore(raw: unknown): AccessoryStore {
  const store = emptyAccessoryStore();
  if (!raw || typeof raw !== "object") return store;
  const data = raw as Record<string, unknown>;
  if (data.installed && typeof data.installed === "object") {
    for (const [vehicleId, list] of Object.entries(data.installed as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      store.installed[vehicleId] = list.map(readPart).filter((part): part is InstalledPart => part !== null);
    }
  }
  if (data.settings && typeof data.settings === "object") {
    for (const [vehicleId, value] of Object.entries(data.settings as Record<string, unknown>)) {
      store.settings[vehicleId] = readSettings(value);
    }
  }
  if (data.seeded && typeof data.seeded === "object") {
    for (const [vehicleId, value] of Object.entries(data.seeded as Record<string, unknown>)) {
      store.seeded[vehicleId] = value === true;
    }
  }
  store.seedVersion = typeof data.seedVersion === "number" ? data.seedVersion : 0;
  return store;
}

function legacyParts(vehicleId: string, mods: Partial<Mods> | undefined): InstalledPart[] {
  if (!mods) return [];
  const parts: InstalledPart[] = [];
  const add = (productId: string, label: string) => {
    parts.push({
      id: `legacy-${vehicleId}-${productId}`,
      productId,
      label,
      brand: "",
      custom: productId.startsWith("custom-"),
      installedOn: "",
      pricePaid: null,
      shop: "",
      documentId: null,
    });
  };
  if (vehicleId === "4runner" && mods.armor) {
    add(CUSTOM_4RUNNER_SLIDERS, "Step-style rock sliders");
  }
  if (mods.tires === "wildpeak" && vehicleId === "4runner") add("ti-wildpeak-at4w", "Falken Wildpeak A/T4W");
  if (mods.tires === "baja-boss") add("ti-baja-boss-at", "Mickey Thompson Baja Boss A/T tires");
  if (mods.wheels === "black") add(CUSTOM_TACOMA_WHEELS, "Black wheels");
  if (mods.wheels === "bronze") add("wh-trd-pro-bronze", "TRD bronze wheels");
  if (mods.grille === "trd-pro" && vehicleId === "tacoma") add("gr-trd-pro-style-tacoma", "TRD Pro-style grille");
  if (mods.rack && vehicleId !== "elantra") add("legacy-rack", "Roof rack");
  if (mods.lights) add("legacy-lights", "Lighting");
  if (mods.bed) add("legacy-bed", "Bed extender");
  if (mods.skid === "front") add("legacy-skid-front", "Front skid plate");
  if (mods.skid === "full") add("legacy-skid-full", "Skid plates");
  if (mods.stance === "lifted" && vehicleId !== "tacoma") add("legacy-lift", "Lift");
  return parts;
}

export function hydrateAccessories(
  saved: unknown,
  legacyMods: Record<string, Partial<Mods>> | undefined,
): AccessoryStore {
  const store = parseAccessoryStore(saved);
  if (store.seedVersion !== ACCESSORY_SEED_VERSION) {
    for (const vehicle of fleet) {
      store.installed[vehicle.id] = startingInstalled(vehicle.id);
      store.seeded[vehicle.id] = true;
      store.settings[vehicle.id] = store.settings[vehicle.id] ?? { ...EMPTY_SETTINGS };
    }
    store.seedVersion = ACCESSORY_SEED_VERSION;
    return store;
  }
  for (const vehicle of fleet) {
    if (store.seeded[vehicle.id]) {
      store.installed[vehicle.id] = oneRocker(store.installed[vehicle.id] ?? []);
      continue;
    }
    const existing = store.installed[vehicle.id];
    if (existing && existing.length > 0) {
      store.seeded[vehicle.id] = true;
      continue;
    }
    const migrated = legacyParts(vehicle.id, legacyMods?.[vehicle.id]);
    const starting = startingInstalled(vehicle.id);
    if (starting.length > 0) {
      const merged = [...starting];
      for (const part of migrated) {
        if (!merged.some((item) => item.productId === part.productId || item.label === part.label)) merged.push(part);
      }
      store.installed[vehicle.id] = merged;
    } else {
      store.installed[vehicle.id] = migrated;
    }
    store.installed[vehicle.id] = oneRocker(store.installed[vehicle.id] ?? []);
    store.seeded[vehicle.id] = true;
    store.settings[vehicle.id] = store.settings[vehicle.id] ?? { ...EMPTY_SETTINGS };
  }
  store.seedVersion = ACCESSORY_SEED_VERSION;
  return store;
}

export function photoMods(vehicleId: string, parts: InstalledPart[]): Mods {
  const base = startingMods(vehicleId);
  const tube = vehicleId === "4runner" && tubeSliderProductInstalled(parts);
  return { ...base, armor: tube, sliderStyle: tube ? "tube" : "step", paint: "stock", tint: 0, stance: "stock", wheels: "stock", tires: "stock" };
}

export function productLabel(product: CatalogProduct): string {
  if (product.id === "ti-baja-boss-at") return "Mickey Thompson Baja Boss A/T tires";
  if (product.id === "ti-wildpeak-at4w") return "Falken Wildpeak A/T4W";
  if (product.id === "su-bilstein-5100-tacoma") return "Bilstein 5100, 2 inch lift, Eibach springs";
  if (product.id === "gr-trd-pro-style-tacoma") return "TRD Pro-style grille";
  if (product.id === "sk-trd-front-4runner") return "TRD front skid plate";
  return product.name;
}

export function withInstalledBrand(parts: InstalledPart[], id: string, brand: string): InstalledPart[] {
  return parts.map((part) => (part.id === id ? { ...part, brand } : part));
}

export function catalogHasVehicle(vehicleId: string): boolean {
  return isTruckId(vehicleId) && CATALOG.some((product) => product.vehicles.includes(vehicleId));
}

export function knownProduct(id: string): CatalogProduct | undefined {
  return productById(id);
}

export function parseBed(value: string): BedLength | null {
  return value === "5" || value === "6" ? value : null;
}

export function parseKdss(value: string): Kdss | null {
  return value === "yes" || value === "no" ? value : null;
}
