import { boltLabels, itemStatus, type Mods, type Vehicle } from "@/lib/fleet";

export type Face = "front" | "side" | "rear" | "top" | "bottom" | "cabin" | "engine" | "chassis";

export const OUTSIDE: Face[] = ["front", "side", "rear", "top", "bottom"];
export const INSIDE: Face[] = ["cabin", "engine", "chassis"];

export const FACE_LABEL: Record<Face, string> = {
  front: "Front",
  side: "Side",
  rear: "Back",
  top: "Top",
  bottom: "Bottom",
  cabin: "Cabin",
  engine: "Engine bay",
  chassis: "Chassis",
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
  installed: string[] = [],
): Station[] {
  const labels = installed.length > 0 ? installed : [];
  const has = (pattern: RegExp) => labels.some((label) => pattern.test(label));
  const bolts = boltLabels(vehicle.id);
  const rock = has(/slider/i)
    ? labels.find((label) => /slider/i.test(label)) ?? "Rock sliders"
    : vehicle.id === "tacoma" && labels.length === 0
      ? "Rhino Liner tube sliders"
      : `Stock ${bolts.armor.toLowerCase()}`;
  const suspension = labels.find((label) => /bilstein|lift|eibach|ome|icon/i.test(label)) ?? (vehicle.id === "tacoma" && labels.length === 0 ? "Bilstein 5100, 2 inch lift, Eibach springs" : "Stock ride height");
  const wheels = labels.find((label) => /wheel/i.test(label)) ?? "Stock wheels";
  const tires = labels.find((label) => /tire/i.test(label));
  const roof = has(/rack/i) ? labels.find((label) => /rack/i.test(label)) ?? "Roof rack" : "Bare roof";
  const skid = labels.find((label) => /skid/i.test(label)) ?? "No skid plate";
  void mods;

  const list: Station[] = [];
  const add = (id: string, label: string, detail: string, tone: Station["tone"]) => list.push({ id, label, detail, tone });

  if (face === "front") {
    add("lamps", "Lighting", has(/light/i) ? labels.find((label) => /light/i.test(label)) ?? "Lighting" : "Stock lamps", has(/light/i) ? "on" : "stock");
    add("nose-skid", "Front skid", skid, skid === "No skid plate" ? "stock" : "on");
  }
  if (face === "side") {
    add("rocker", "Rocker", rock, /slider/i.test(rock) ? "on" : "stock");
    add("stance", "Suspension", suspension, suspension === "Stock ride height" ? "stock" : "on");
    add("glass", "Glass", "Factory glass", "stock");
  }
  if (face === "rear") {
    if (vehicle.id === "tacoma") add("bed", "Bed", has(/bed|tonneau|extender/i) ? labels.find((label) => /bed|tonneau|extender/i.test(label)) ?? "Bed part" : "Stock tailgate", has(/bed|tonneau|extender/i) ? "on" : "stock");
    else add("tail", "Rear", "Stock rear", "stock");
  }
  if (face === "top") {
    add("roof", "Roof", roof, roof === "Bare roof" ? "stock" : "on");
  }
  if (face === "bottom") {
    add("skids", "Skid plates", skid, skid === "No skid plate" ? "stock" : "on");
    add("wheels", "Wheels", tires ? `${wheels}, ${tires}` : wheels, wheels === "Stock wheels" && !tires ? "stock" : "on");
    add("under-susp", "Suspension", suspension, suspension === "Stock ride height" ? "stock" : "on");
  }
  if (face === "cabin") {
    add("radio", "Radio", has(/radio|head unit|audio/i) ? "Aftermarket audio" : "Stock radio", has(/radio|head unit|audio/i) ? "on" : "stock");
    add("speakers", "Speakers", has(/speaker/i) ? "Upgraded speakers" : "Stock speakers", has(/speaker/i) ? "on" : "stock");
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
    add("frame", "Frame", rock, /slider/i.test(rock) ? "on" : "stock");
    add("shocks", "Shocks", suspension, suspension === "Stock ride height" ? "stock" : "on");
  }
  return list;
}
