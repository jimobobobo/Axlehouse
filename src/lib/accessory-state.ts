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

export const ACCESSORY_SEED_VERSION = 2;

export const EMPTY_SETTINGS: VehicleSettings = {
  bedLength: null,
  kdss: null,
  tireSize: null,
};

const STARTING: Record<string, { productId: string; label: string }[]> = {
  tacoma: [
    { productId: "taco-rhino-sliders", label: "Rhino Liner coated tube rock sliders" },
    { productId: "taco-bilstein-5100", label: "Bilstein 5100, 2 inch lift, Eibach springs" },
    { productId: "tire-baja-boss", label: "Mickey Thompson Baja Boss A/T tires" },
    { productId: "wheel-black", label: "Black wheels" },
    { productId: "taco-trd-grille", label: "TRD Pro-style grille" },
  ],
  "4runner": [
    { productId: "4r-tube-sliders", label: "Tube rock sliders" },
    { productId: "tire-wildpeak", label: "Falken Wildpeak A/T tires" },
  ],
};

export function emptyAccessoryStore(): AccessoryStore {
  return { installed: {}, settings: {}, seeded: {}, seedVersion: 0 };
}

export function startingInstalled(vehicleId: string): InstalledPart[] {
  return (STARTING[vehicleId] ?? []).map((item, index) => ({
    id: `start-${vehicleId}-${index}`,
    productId: item.productId,
    label: item.label,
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

export function tubeSlidersInstalled(parts: InstalledPart[]): boolean {
  return parts.some((part) => part.productId === "4r-tube-sliders" || part.productId === "taco-rhino-sliders");
}

export function isRockerPart(part: InstalledPart): boolean {
  const product = productById(part.productId);
  if (product) return product.category === "sliders";
  return /slider|running board|rock rail/i.test(part.label) || part.productId.includes("slider") || part.productId === "legacy-4runner-armor";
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
  return parts.map((part) => part.label);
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
      installedOn: "",
      pricePaid: null,
      shop: "",
      documentId: null,
    });
  };
  if (vehicleId === "4runner" && mods.armor && (mods.sliderStyle === "tube" || mods.sliderStyle == null) && !mods.sliderAngle) {
    add("4r-tube-sliders", "Tube rock sliders");
  } else if (vehicleId === "4runner" && mods.armor) {
    add("legacy-4runner-armor", "Rock sliders");
  }
  if (mods.tires === "wildpeak") add("tire-wildpeak", "Falken Wildpeak A/T tires");
  if (mods.tires === "baja-boss") add("tire-baja-boss", "Mickey Thompson Baja Boss A/T tires");
  if (mods.wheels === "black") add("wheel-black", "Black wheels");
  if (mods.wheels === "bronze") add("wheel-trd-bronze", "TRD bronze wheels");
  if (mods.grille === "trd-pro" && vehicleId === "tacoma") add("taco-trd-grille", "TRD Pro-style grille");
  if (mods.rack) add("legacy-rack", "Roof rack");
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
  const tube = vehicleId === "4runner" && parts.some((part) => part.productId === "4r-tube-sliders");
  return { ...base, armor: tube, paint: "stock", tint: 0, stance: "stock", wheels: "stock" };
}

export function productLabel(product: CatalogProduct): string {
  if (product.id === "tire-baja-boss") return "Mickey Thompson Baja Boss A/T tires";
  if (product.id === "tire-wildpeak") return "Falken Wildpeak A/T tires";
  if (product.id === "tire-ko3") return "BFGoodrich KO3 tires";
  if (product.id === "taco-trd-grille") return "TRD Pro-style grille";
  if (product.id === "wheel-trd-bronze") return "TRD bronze wheels";
  return product.name;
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
