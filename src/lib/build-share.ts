import {
  GRILLES,
  PAINTS,
  TIRES,
  WHEELS,
  boltLabels,
  fleet,
  formatUsage,
  partsFor,
  remain,
  serviceTone,
  startingMods,
  type GrilleId,
  type Mods,
  type PaintId,
  type RackKind,
  type Skid,
  type SliderStyle,
  type Stance,
  type TireId,
  type Vehicle,
  type WheelId,
} from "./fleet";
import { previewPathPrefix } from "./preview-path-prefix";

export const LOT_KEY = "axlehouse-lot";
export const SHARE_VERSION = 1;
const MAX_TOKEN_CHARS = 4096;

export type BuildSnapshot = {
  v: typeof SHARE_VERSION;
  vehicleId: string;
  usage: number;
  mods: Mods;
  done: Record<string, number>;
  installed?: string[];
};

export type CardCopy = {
  name: string;
  paint: string;
  tags: string[];
  mileage: string;
  nextService: string;
  serviceDue: boolean;
};

type LotSaved = {
  vehicleId?: string;
  mods?: Record<string, Mods>;
  done?: Record<string, number>;
  usage?: Record<string, number>;
  place?: { name: string; lat: number; lon: number } | null;
};

const PAINT_IDS = new Set(PAINTS.map((item) => item.id));
const WHEEL_IDS = new Set(WHEELS.map((item) => item.id));
const STANCES = new Set<Stance>(["slammed", "stock", "lifted"]);
const SLIDERS = new Set<SliderStyle>(["tube", "plate", "step", "kickout"]);
const RACKS = new Set<RackKind>(["crossbars", "basket"]);
const SKIDS = new Set<Skid>(["off", "front", "full"]);
const TIRES_IDS = new Set(TIRES.map((item) => item.id));
const GRILLE_IDS = new Set(GRILLES.map((item) => item.id));
const TINTS = new Set([0, 0.45, 0.75]);

export function vehicleById(id: string): Vehicle | undefined {
  return fleet.find((item) => item.id === id);
}

export function snapshotFrom(
  vehicle: Vehicle,
  mods: Mods,
  done: Record<string, number>,
  usage: number,
  installed: string[] = [],
): BuildSnapshot {
  const serviceDone: Record<string, number> = {};
  for (const service of vehicle.services) {
    const value = done[service.id];
    if (typeof value === "number" && Number.isFinite(value)) serviceDone[service.id] = value;
  }
  return {
    v: SHARE_VERSION,
    vehicleId: vehicle.id,
    usage,
    mods: { ...startingMods(vehicle.id), ...mods },
    done: serviceDone,
    installed: installed.filter((label) => typeof label === "string" && label.trim()).slice(0, 12),
  };
}

export function encodeBuild(snapshot: BuildSnapshot): string {
  const json = JSON.stringify(pack(snapshot));
  return toBase64Url(json);
}

export function decodeBuild(token: string): BuildSnapshot | null {
  if (!token || token.length > MAX_TOKEN_CHARS) return null;
  try {
    const json = fromBase64Url(token);
    if (!json) return null;
    return unpack(JSON.parse(json) as unknown);
  } catch {
    return null;
  }
}

export function sharePath(token: string): string {
  return `/b/${token}`;
}

export function absoluteShareUrl(token: string): string {
  const prefix =
    typeof window === "undefined"
      ? ""
      : (previewPathPrefix(window.location.hostname, window.location.pathname) ?? "");
  return `${window.location.origin}${prefix}${sharePath(token)}`;
}

export function stockPaintLabel(vehicle: Vehicle): string {
  if (vehicle.id === "tacoma") return "Gunmetal gray metallic";
  if (vehicle.id === "4runner") return "Magnetic Gray Metallic";
  if (vehicle.id === "elantra") return "Black paint";
  if (vehicle.id === "mower") return "John Deere green";
  return "Stock finish";
}

export function cardCopy(snapshot: BuildSnapshot): CardCopy | null {
  const vehicle = vehicleById(snapshot.vehicleId);
  if (!vehicle) return null;
  const live = { ...vehicle, usage: snapshot.usage };
  const service = nextService(live, snapshot.done);
  return {
    name: vehicle.id === "4runner" ? "2023 Toyota 4Runner TRD Off-Road Premium" : vehicle.name,
    paint: paintLine(vehicle, snapshot.mods),
    tags: snapshot.installed && snapshot.installed.length > 0 ? snapshot.installed.slice(0, 8) : modTags(vehicle, snapshot.mods),
    mileage: formatUsage(snapshot.usage, vehicle.unit),
    nextService: service.label,
    serviceDue: service.due,
  };
}

export function applySharedBuild(snapshot: BuildSnapshot): void {
  const vehicle = vehicleById(snapshot.vehicleId);
  if (!vehicle) return;
  const saved = readLot();
  const next: LotSaved = {
    vehicleId: vehicle.id,
    mods: { ...(saved.mods ?? {}), [vehicle.id]: { ...startingMods(vehicle.id), ...snapshot.mods } },
    done: { ...(saved.done ?? {}), ...snapshot.done },
    usage: { ...(saved.usage ?? {}), [vehicle.id]: snapshot.usage },
    place: saved.place ?? null,
  };
  localStorage.setItem(LOT_KEY, JSON.stringify(next));
}

function paintLine(vehicle: Vehicle, mods: Mods): string {
  void mods;
  return stockPaintLabel(vehicle);
}

function modTags(vehicle: Vehicle, mods: Mods): string[] {
  const tags: string[] = [];
  const bolts = boltLabels(vehicle.id);
  if (mods.paint !== "stock") {
    const paint = PAINTS.find((item) => item.id === mods.paint);
    if (paint) tags.push(`${paint.label} paint`);
  } else if (vehicle.id === "elantra") {
    tags.push("Black paint");
  }
  if (mods.wheels !== "stock") {
    const wheel = WHEELS.find((item) => item.id === mods.wheels);
    if (wheel) tags.push(`${wheel.label} wheels`);
  } else if (vehicle.id === "elantra") {
    tags.push("Dark wheels");
  }
  if (mods.stance === "lifted") tags.push("Lifted");
  if (mods.stance === "slammed") tags.push("Slammed");
  if (mods.tint === 0.45) tags.push("Tint");
  if (mods.tint === 0.75) tags.push("Limo tint");
  if (mods.lights) tags.push("Light bar");
  if (mods.rack && vehicle.id !== "elantra") tags.push(mods.rackKind === "basket" ? "Basket rack" : bolts.rack);
  if (mods.awning) tags.push("Awning");
  if (mods.bed) tags.push("Bed extender");
  if (mods.armor && vehicle.id !== "elantra") {
    if (vehicle.id === "tacoma") {
      tags.push("Rhino Liner tube sliders");
    } else {
      const angle = mods.sliderAngle ? ` ${mods.sliderAngle}°` : "";
      tags.push(`${bolts.armor}${angle}`);
    }
  }
  if (vehicle.id === "tacoma") tags.push("Bilstein 5100, 2 inch lift, Eibach springs");
  if (mods.skid === "front") tags.push("TRD front skid plate");
  if (mods.skid === "full") tags.push("Underbody skids");
  if (mods.tires === "baja-boss") tags.push("Mickey Thompson Baja Boss A/T tires");
  if (mods.tires === "wildpeak") tags.push("Falken Wildpeak A/T4W tires");
  if (mods.grille === "trd-pro") tags.push("TRD Pro grille");
  if (mods.radio) tags.push("Head unit");
  if (mods.speakers) tags.push("Speakers");

  const named = partsFor(vehicle.id)
    .filter((part) => part.id !== "wing" && part.id !== "skirts")
    .filter((part) => part.isOn(mods, vehicle))
    .map((part) => part.label);
  for (const label of named) {
    if (!tags.some((tag) => tagsOverlap(tag, label))) tags.push(label);
  }

  if (tags.length === 0) tags.push("Stock setup");
  return tags.slice(0, vehicle.id === "tacoma" ? 8 : 6);
}

function tagsOverlap(left: string, right: string): boolean {
  const a = left.toLowerCase();
  const b = right.toLowerCase();
  return a === b || a.includes(b) || b.includes(a);
}

function nextService(
  vehicle: Vehicle,
  done: Record<string, number>,
): { label: string; due: boolean } {
  let best = vehicle.services[0];
  let bestLeft = Number.POSITIVE_INFINITY;
  for (const service of vehicle.services) {
    const left = remain(service, vehicle.usage, done[service.id]);
    if (left < bestLeft) {
      best = service;
      bestLeft = left;
    }
  }
  if (!best) return { label: "Service", due: false };
  const tone = serviceTone(bestLeft, best.interval);
  if (bestLeft < 0) return { label: `${best.name} due`, due: true };
  if (tone === "soon" || tone === "due") return { label: `${best.name} due soon`, due: true };
  return { label: best.name, due: false };
}

function pack(snapshot: BuildSnapshot) {
  return {
    v: snapshot.v,
    i: snapshot.vehicleId,
    u: snapshot.usage,
    m: snapshot.mods,
    d: snapshot.done,
    p: snapshot.installed ?? [],
  };
}

function unpack(raw: unknown): BuildSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (data.v !== SHARE_VERSION) return null;
  if (typeof data.i !== "string" || !vehicleById(data.i)) return null;
  if (typeof data.u !== "number" || !Number.isFinite(data.u) || data.u < 0) return null;
  const vehicle = vehicleById(data.i)!;
  const mods = readMods(data.m, vehicle.id);
  if (!mods) return null;
  const done = readDone(data.d, vehicle);
  if (!done) return null;
  const installed = Array.isArray(data.p)
    ? data.p.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 12)
    : undefined;
  return { v: SHARE_VERSION, vehicleId: vehicle.id, usage: data.u, mods, done, installed };
}

function readMods(raw: unknown, vehicleId: string): Mods | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const paint = data.paint;
  const wheels = data.wheels;
  const stance = data.stance;
  const tint = data.tint;
  const rackKind = data.rackKind;
  const sliderStyle = data.sliderStyle;
  const skid = data.skid;
  const start = startingMods(vehicleId);
  const tires = data.tires ?? start.tires;
  const grille = data.grille ?? start.grille;
  if (typeof paint !== "string" || !PAINT_IDS.has(paint as PaintId)) return null;
  if (typeof wheels !== "string" || !WHEEL_IDS.has(wheels as WheelId)) return null;
  if (typeof stance !== "string" || !STANCES.has(stance as Stance)) return null;
  if (typeof tint !== "number" || !TINTS.has(tint)) return null;
  if (typeof rackKind !== "string" || !RACKS.has(rackKind as RackKind)) return null;
  if (typeof sliderStyle !== "string" || !SLIDERS.has(sliderStyle as SliderStyle)) return null;
  if (typeof skid !== "string" || !SKIDS.has(skid as Skid)) return null;
  if (typeof tires !== "string" || !TIRES_IDS.has(tires as TireId)) return null;
  if (typeof grille !== "string" || !GRILLE_IDS.has(grille as GrilleId)) return null;
  if (typeof data.sliderAngle !== "number" || !Number.isFinite(data.sliderAngle)) return null;
  const flags = ["lights", "rack", "armor", "bed", "awning", "radio", "speakers"] as const;
  for (const flag of flags) {
    if (typeof data[flag] !== "boolean") return null;
  }
  return {
    paint: paint as PaintId,
    tint: tint as Mods["tint"],
    stance: stance as Stance,
    wheels: wheels as WheelId,
    lights: data.lights as boolean,
    rack: data.rack as boolean,
    rackKind: rackKind as RackKind,
    armor: data.armor as boolean,
    sliderStyle: sliderStyle as SliderStyle,
    sliderAngle: data.sliderAngle,
    bed: data.bed as boolean,
    awning: data.awning as boolean,
    skid: skid as Skid,
    tires: tires as TireId,
    grille: grille as GrilleId,
    radio: data.radio as boolean,
    speakers: data.speakers as boolean,
  };
}

function readDone(raw: unknown, vehicle: Vehicle): Record<string, number> | null {
  if (raw == null) return {};
  if (typeof raw !== "object") return null;
  const allowed = new Set(vehicle.services.map((service) => service.id));
  const done: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.has(key)) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
    done[key] = value;
  }
  return done;
}

function readLot(): LotSaved {
  try {
    const raw = localStorage.getItem(LOT_KEY);
    return raw ? (JSON.parse(raw) as LotSaved) : {};
  } catch {
    return {};
  }
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(token: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;
  const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
