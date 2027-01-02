import { boltLabels, itemStatus, type Mods, type Vehicle } from "@/lib/fleet";

export type Face = "front" | "side" | "rear" | "top" | "bottom" | "cabin" | "engine" | "chassis" | "trunk";

export const OUTSIDE: Face[] = ["front", "side", "rear", "top", "bottom"];
export const INSIDE: Face[] = ["cabin", "engine", "chassis", "trunk"];

export const FACE_LABEL: Record<Face, string> = {
  front: "Front",
  side: "Side",
  rear: "Back",
  top: "Top",
  bottom: "Bottom",
  cabin: "Cabin",
  engine: "Engine bay",
  chassis: "Chassis",
  trunk: "Trunk",
};

export type Station = {
  id: string;
  label: string;
  detail: string;
  tone: "on" | "due" | "soon" | "stock";
};

function job(
  vehicle: Vehicle,
  done: Record<string, number>,
  usage: number,
  pattern: RegExp,
  lastDates: Record<string, string> = {},
  asOf = new Date(),
): Station["tone"] | null {
  const service = vehicle.services.find((item) => pattern.test(item.name));
  if (!service) return null;
  const tone = itemStatus(service, usage, done[service.id], lastDates[service.id], asOf).tone;
  if (tone === "ok") return "stock";
  return tone;
}

export function stations(
  vehicle: Vehicle,
  mods: Mods,
  done: Record<string, number>,
  usage: number,
  face: Face,
  lastDates: Record<string, string> = {},
  asOf = new Date(),
): Station[] {
  const bolts = boltLabels(vehicle.id);
  const rock =
    vehicle.id === "tacoma"
      ? "Rhino Liner tube sliders"
      : !mods.armor
        ? `Stock ${bolts.armor.toLowerCase()}`
        : `${bolts.armor}${vehicle.id === "4runner" ? `, ${mods.sliderStyle}, ${mods.sliderAngle}°` : ""}`;
  const tacomaSuspension = "Bilstein 5100, 2 inch lift, Eibach springs";
  const tacomaWheels = "Black wheels, Mickey Thompson Baja Boss A/T";
  const roof = !mods.rack ? "Bare roof" : mods.rackKind === "basket" ? "Basket rack loaded" : "Cross bars loaded";
  const skid =
    mods.skid === "full"
      ? "Full underbody: engine, trans, transfer case, fuel tank"
      : mods.skid === "front"
        ? "TRD front skid only"
        : "No skid plate";

  const list: Station[] = [];
  const add = (id: string, label: string, detail: string, tone: Station["tone"]) => list.push({ id, label, detail, tone });

  if (face === "front") {
    add("lamps", "Lighting", mods.lights ? "Light bar loaded" : "Stock lamps", mods.lights ? "on" : "stock");
    add("nose-skid", "Front skid", skid, mods.skid === "off" ? "stock" : "on");
  }
  if (face === "side") {
    add("rocker", "Rocker", rock, vehicle.id === "tacoma" || mods.armor ? "on" : "stock");
    add(
      "stance",
      "Suspension",
      vehicle.id === "tacoma"
        ? tacomaSuspension
        : mods.stance === "stock"
          ? "Stock ride height"
          : mods.stance === "lifted"
            ? "Lifted"
            : "Slammed",
      vehicle.id === "tacoma" || mods.stance !== "stock" ? "on" : "stock",
    );
    add("glass", "Glass", mods.tint === 0 ? "Clear" : mods.tint === 0.45 ? "Tint" : "Limo tint", mods.tint ? "on" : "stock");
  }
  if (face === "rear") {
    if (vehicle.id === "tacoma") add("bed", "Bed", mods.bed ? "Bed extender loaded, about two feet" : "Stock tailgate", mods.bed ? "on" : "stock");
    else if (vehicle.id === "elantra") add("wing", "Deck", mods.rack ? "Rear wing loaded" : "Stock deck", mods.rack ? "on" : "stock");
    else add("tail", "Rear", mods.rack && vehicle.id === "moped" ? "Rear rack loaded" : "Stock rear", mods.rack && vehicle.id === "moped" ? "on" : "stock");
  }
  if (face === "top") {
    add("roof", "Roof", roof, mods.rack ? "on" : "stock");
    if (vehicle.id === "4runner" || vehicle.id === "tacoma") {
      add("awning", "Awning", mods.awning ? "Awning loaded" : "No awning", mods.awning ? "on" : "stock");
    }
  }
  if (face === "bottom") {
    add("skids", "Skid plates", skid, mods.skid === "off" ? "stock" : "on");
    add(
      "wheels",
      "Wheels",
      vehicle.id === "tacoma" ? tacomaWheels : mods.wheels === "stock" ? "Stock wheels" : `${mods.wheels} wheels`,
      vehicle.id === "tacoma" || mods.wheels !== "stock" ? "on" : "stock",
    );
    add(
      "under-susp",
      "Suspension",
      vehicle.id === "tacoma" ? tacomaSuspension : mods.stance === "lifted" ? "Lifted" : mods.stance === "slammed" ? "Lowered" : "Stock",
      vehicle.id === "tacoma" || mods.stance !== "stock" ? "on" : "stock",
    );
  }
  if (face === "cabin") {
    add("radio", "Radio", mods.radio ? "Aftermarket head unit" : "Stock radio", mods.radio ? "on" : "stock");
    add("speakers", "Speakers", mods.speakers ? "Upgraded speakers" : "Stock speakers", mods.speakers ? "on" : "stock");
    const cabin = job(vehicle, done, usage, /cabin/i, lastDates, asOf);
    if (cabin) add("filter", "Cabin filter", cabin === "stock" ? "On schedule" : cabin === "due" ? "Due" : "Due soon", cabin);
  }
  if (face === "engine") {
    for (const [id, pattern, label] of [
      ["oil", /oil change/i, "Oil"],
      ["air", /^(engine )?air filter$/i, "Air filter"],
      ["cool", /coolant/i, "Coolant"],
    ] as const) {
      const tone = job(vehicle, done, usage, pattern, lastDates, asOf);
      if (!tone) continue;
      add(id, label, tone === "stock" ? "On schedule" : tone === "due" ? "Due" : "Due soon", tone);
    }
  }
  if (face === "chassis") {
    for (const [id, pattern, label] of [
      ["brake", /brake pads|brake inspection/i, "Brakes"],
      ["tire", /tire/i, "Tires"],
    ] as const) {
      const tone = job(vehicle, done, usage, pattern, lastDates, asOf);
      if (!tone) continue;
      add(id, label, tone === "stock" ? "On schedule" : tone === "due" ? "Due" : "Due soon", tone);
    }
    add("frame", "Frame", rock, vehicle.id === "tacoma" || mods.armor ? "on" : "stock");
    add(
      "shocks",
      "Shocks",
      vehicle.id === "tacoma" ? tacomaSuspension : mods.stance === "lifted" ? "Lifted suspension" : "Stock suspension",
      vehicle.id === "tacoma" || mods.stance === "lifted" ? "on" : "stock",
    );
  }
  if (face === "trunk") {
    add("brace", "Rear strut brace", "Rear strut brace (red), installed", "on");
  }
  return list;
}
