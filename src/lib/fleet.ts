export type Unit = "miles" | "hours";
export type Facing = "left" | "right";
export type Scene = "crawl" | "street" | "yard" | "corner";
export type Bolt = "rack" | "armor";

export type Service = {
  id: string;
  name: string;
  interval: number;
  lastDone: number;
};

export type Vehicle = {
  id: string;
  name: string;
  short: string;
  year: number;
  make: string;
  model: string;
  usage: number;
  unit: Unit;
  image: string;
  /**
   * Photo used when rock sliders are on. The 4Runner stage swaps this in
   * and never draws slider lines or bars over either shot.
   */
  imageArmor?: string;
  facing: Facing;
  scene: Scene;
  trailAngle: number;
  mpg: string;
  fuel: string;
  rockauto: string | null;
  services: Service[];
};

export type PaintId = "stock" | "cement" | "army" | "midnight" | "pearl" | "solar" | "bronze";
export type WheelId = "stock" | "black" | "bronze" | "silver";
export type SliderStyle = "tube" | "plate" | "step" | "kickout";
export type Stance = "slammed" | "stock" | "lifted";

export type RackKind = "crossbars" | "basket";

export type Skid = "off" | "front" | "full";
export type TireId = "stock" | "baja-boss" | "wildpeak";
export type GrilleId = "stock" | "trd-pro";

export type Mods = {
  paint: PaintId;
  tint: 0 | 0.45 | 0.75;
  stance: Stance;
  wheels: WheelId;
  lights: boolean;
  rack: boolean;
  rackKind: RackKind;
  armor: boolean;
  sliderStyle: SliderStyle;
  sliderAngle: number;
  bed: boolean;
  awning: boolean;
  skid: Skid;
  tires: TireId;
  grille: GrilleId;
  radio: boolean;
  speakers: boolean;
};

export const DEFAULT_MODS: Mods = {
  paint: "stock",
  tint: 0,
  stance: "stock",
  wheels: "stock",
  lights: false,
  rack: false,
  rackKind: "crossbars",
  armor: false,
  sliderStyle: "tube",
  sliderAngle: 0,
  bed: false,
  awning: false,
  skid: "off",
  tires: "stock",
  grille: "stock",
  radio: false,
  speakers: false,
};

export const TIRES: { id: TireId; label: string; vehicles: string[] }[] = [
  { id: "stock", label: "Stock tires", vehicles: ["4runner", "tacoma"] },
  { id: "baja-boss", label: "Mickey Thompson Baja Boss", vehicles: ["tacoma"] },
  { id: "wildpeak", label: "Falken Wildpeak A/T4W", vehicles: ["4runner"] },
];

export const GRILLES: { id: GrilleId; label: string }[] = [
  { id: "stock", label: "Stock grille" },
  { id: "trd-pro", label: "TRD Pro grille" },
];

export function startingMods(vehicleId: string): Mods {
  if (vehicleId === "tacoma") {
    return {
      ...DEFAULT_MODS,
      armor: true,
      sliderStyle: "step",
      sliderAngle: 0,
      tires: "baja-boss",
      grille: "trd-pro",
    };
  }
  if (vehicleId === "4runner") {
    return { ...DEFAULT_MODS, skid: "front", tires: "wildpeak" };
  }
  return { ...DEFAULT_MODS };
}

export const SLIDER_STYLES: { id: SliderStyle; label: string }[] = [
  { id: "tube", label: "Tube" },
  { id: "plate", label: "Plate" },
  { id: "step", label: "Step" },
  { id: "kickout", label: "Kick-out" },
];

export const PAINTS: { id: PaintId; label: string; hex: string | null }[] = [
  { id: "stock", label: "Stock", hex: null },
  { id: "cement", label: "Cement", hex: "#c8c2b4" },
  { id: "army", label: "Army", hex: "#4e5c3c" },
  { id: "midnight", label: "Midnight", hex: "#1a2330" },
  { id: "pearl", label: "Pearl", hex: "#f3efe4" },
  { id: "solar", label: "Solar", hex: "#d9783a" },
  { id: "bronze", label: "Bronze", hex: "#8d5e34" },
];

export const WHEELS: { id: WheelId; label: string; hex: string | null }[] = [
  { id: "stock", label: "Stock", hex: null },
  { id: "black", label: "Black", hex: "#161616" },
  { id: "bronze", label: "Bronze", hex: "#8d6232" },
  { id: "silver", label: "Machined", hex: "#d5d8dc" },
];

export const fleet: Vehicle[] = [
  {
    id: "4runner",
    name: "2023 Toyota 4Runner",
    short: "4Runner",
    year: 2023,
    make: "toyota",
    model: "4runner",
    usage: 36500,
    unit: "miles",
    image: "/fleet/4runner-build.png",
    imageArmor: "/fleet/4runner-build-sliders.png",
    facing: "left",
    scene: "crawl",
    trailAngle: 20,
    mpg: "17 combined",
    fuel: "Regular",
    rockauto: "https://www.rockauto.com/en/catalog/toyota,2023,4runner",
    services: [
      { id: "4r-oil", name: "Oil change", interval: 5000, lastDone: 31800 },
      { id: "4r-tire", name: "Tire rotation", interval: 5000, lastDone: 33000 },
      { id: "4r-brake", name: "Brake inspection", interval: 15000, lastDone: 28000 },
      { id: "4r-cabin", name: "Cabin filter", interval: 15000, lastDone: 25000 },
    ],
  },
  {
    id: "tacoma",
    name: "2016 Toyota Tacoma",
    short: "Tacoma",
    year: 2016,
    make: "toyota",
    model: "tacoma",
    usage: 177670,
    unit: "miles",
    image: "/fleet/tacoma-build.png",
    facing: "left",
    scene: "crawl",
    trailAngle: 25,
    mpg: "20 combined",
    fuel: "Regular",
    rockauto: "https://www.rockauto.com/en/catalog/toyota,2016,tacoma",
    services: [
      { id: "ta-oil", name: "Oil change", interval: 5000, lastDone: 173200 },
      { id: "ta-tire", name: "Tire rotation", interval: 5000, lastDone: 174200 },
      { id: "ta-brake", name: "Brake inspection", interval: 10000, lastDone: 170000 },
      { id: "ta-coolant", name: "Coolant flush", interval: 30000, lastDone: 155000 },
    ],
  },
  {
    id: "elantra",
    name: "2026 Hyundai Elantra N",
    short: "Elantra N",
    year: 2026,
    make: "hyundai",
    model: "elantra",
    usage: 6700,
    unit: "miles",
    image: "/fleet/elantra-black.jpg",
    facing: "left",
    scene: "street",
    trailAngle: 0,
    mpg: "23–24 combined",
    fuel: "Premium",
    rockauto: "https://www.rockauto.com/en/catalog/hyundai,2026,elantra",
    services: [
      { id: "el-oil", name: "Oil change", interval: 5000, lastDone: 2200 },
      { id: "el-tire", name: "Tire rotation", interval: 5000, lastDone: 3400 },
      { id: "el-brake", name: "Brake inspection", interval: 15000, lastDone: 0 },
    ],
  },
  {
    id: "mower",
    name: "2026 John Deere Mower",
    short: "Mower",
    year: 2026,
    make: "john deere",
    model: "mower",
    usage: 8.5,
    unit: "hours",
    image: "/fleet/mower-cut.jpg",
    facing: "left",
    scene: "yard",
    trailAngle: 0,
    mpg: "1.1–1.9 gal/hr",
    fuel: "Gasoline",
    rockauto: null,
    services: [
      { id: "mo-oil", name: "Oil change", interval: 50, lastDone: 0 },
      { id: "mo-blade", name: "Blade sharpening", interval: 25, lastDone: 0 },
      { id: "mo-air", name: "Air filter", interval: 100, lastDone: 0 },
    ],
  },
  {
    id: "moped",
    name: "Used Moped",
    short: "Moped",
    year: 2019,
    make: "moped",
    model: "scooter",
    usage: 8.5,
    unit: "hours",
    image: "/fleet/moped-lean.jpg",
    facing: "right",
    scene: "corner",
    trailAngle: 0,
    mpg: "80–120+",
    fuel: "Gasoline",
    rockauto: null,
    services: [
      { id: "mp-oil", name: "Oil change", interval: 10, lastDone: 0 },
      { id: "mp-brake", name: "Brake check", interval: 15, lastDone: 2 },
      { id: "mp-tire", name: "Tire inspection", interval: 20, lastDone: 0 },
    ],
  },
];

export function sceneLine(scene: Scene): string {
  if (scene === "street") return "On the street";
  if (scene === "yard") return "On the cut";
  if (scene === "corner") return "In the corner";
  return "On the obstacle";
}

export type Line = { x0: number; y0: number; x1: number; y1: number };

export type Fit = {
  rocker: Line;
  roof: Line;
  lamp: { x: number; y: number };
  bar: { x: number; y: number };
};

export function fitFor(id: string): Fit {
  if (id === "tacoma") {
    return {
      rocker: { x0: 0.24, y0: 0.66, x1: 0.62, y1: 0.74 },
      roof: { x0: 0.38, y0: 0.02, x1: 0.66, y1: 0.06 },
      lamp: { x: 0.1, y: 0.32 },
      bar: { x: 0.4, y: 0.08 },
    };
  }
  if (id === "elantra") {
    return {
      rocker: { x0: 0.34, y0: 0.78, x1: 0.84, y1: 0.8 },
      roof: { x0: 0.7, y0: 0.14, x1: 0.94, y1: 0.22 },
      lamp: { x: 0.16, y: 0.48 },
      bar: { x: 0.28, y: 0.34 },
    };
  }
  if (id === "mower") {
    return {
      rocker: { x0: 0.08, y0: 0.42, x1: 0.28, y1: 0.62 },
      roof: { x0: 0.62, y0: 0.22, x1: 0.88, y1: 0.28 },
      lamp: { x: 0.16, y: 0.36 },
      bar: { x: 0.2, y: 0.3 },
    };
  }
  if (id === "moped") {
    return {
      rocker: { x0: 0.62, y0: 0.55, x1: 0.9, y1: 0.7 },
      roof: { x0: 0.18, y0: 0.34, x1: 0.42, y1: 0.4 },
      lamp: { x: 0.9, y: 0.42 },
      bar: { x: 0.78, y: 0.4 },
    };
  }
  return {
    rocker: { x0: 0.26, y0: 0.64, x1: 0.62, y1: 0.73 },
    roof: { x0: 0.4, y0: 0.02, x1: 0.78, y1: 0.12 },
    lamp: { x: 0.1, y: 0.3 },
    bar: { x: 0.4, y: 0.08 },
  };
}

export function vehiclePhoto(vehicle: Vehicle, mods: Mods): string {
  if (mods.armor && vehicle.imageArmor) return vehicle.imageArmor;
  return vehicle.image;
}

export function boltLabels(id: string): { rack: string; armor: string } {
  if (id === "elantra") return { rack: "Rear wing", armor: "Side skirts" };
  if (id === "mower") return { rack: "Cargo rack", armor: "Brush guard" };
  if (id === "moped") return { rack: "Rear rack", armor: "Crash bars" };
  return { rack: "Roof rack", armor: "Rock sliders" };
}

export type PartSource = "Toyota form" | "Overland" | "Street" | "Inside";

export type Part = {
  id: string;
  vehicles: string[];
  source: PartSource;
  label: string;
  detail: string;
  isOn: (mods: Mods, vehicle: Vehicle) => boolean;
  on: Partial<Mods> | ((vehicle: Vehicle) => Partial<Mods>);
  off: Partial<Mods>;
};

function resolve(part: Part, vehicle: Vehicle): Partial<Mods> {
  return typeof part.on === "function" ? part.on(vehicle) : part.on;
}

export function partApply(part: Part, vehicle: Vehicle): Partial<Mods> {
  return resolve(part, vehicle);
}

export const PARTS: Part[] = [
  {
    id: "crossbars",
    vehicles: ["4runner", "tacoma"],
    source: "Toyota form",
    label: "Cross bars",
    detail: "Toyota roof-rack cross bars for the factory rails.",
    isOn: (mods) => mods.rack && mods.rackKind === "crossbars",
    on: { rack: true, rackKind: "crossbars" },
    off: { rack: false },
  },
  {
    id: "trd-basket",
    vehicles: ["4runner"],
    source: "Toyota form",
    label: "TRD Pro rack",
    detail: "TRD Pro basket roof rack from the 2023 order sheet.",
    isOn: (mods) => mods.rack && mods.rackKind === "basket" && !mods.awning,
    on: { rack: true, rackKind: "basket", awning: false },
    off: { rack: false },
  },
  {
    id: "rock-rails",
    vehicles: ["4runner"],
    source: "Toyota form",
    label: "Rock rails",
    detail: "Genuine Toyota rock rails, steel, black powder coat.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "tube",
    on: { armor: true, sliderStyle: "tube", sliderAngle: 0 },
    off: { armor: false, sliderAngle: 0 },
  },
  {
    id: "boards",
    vehicles: ["4runner"],
    source: "Toyota form",
    label: "Running boards",
    detail: "4Runner running boards.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "step" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "step", sliderAngle: 0 },
    off: { armor: false },
  },
  {
    id: "cali-raised",
    vehicles: ["tacoma"],
    source: "Overland",
    label: "Cali Raised step rock sliders",
    detail: "Cali Raised step rock sliders on the 2016 Tacoma.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "step" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "step", sliderAngle: 0 },
    off: { armor: false, sliderAngle: 0 },
  },
  {
    id: "tube-steps",
    vehicles: ["tacoma"],
    source: "Toyota form",
    label: "Predator steps",
    detail: "2016 Tacoma accessory guide: Predator tube steps.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "tube" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "tube", sliderAngle: 0 },
    off: { armor: false },
  },
  {
    id: "bed",
    vehicles: ["tacoma"],
    source: "Toyota form",
    label: "Bed extender",
    detail: "2016 Tacoma bed extender. Adds about two feet over the tailgate.",
    isOn: (mods) => mods.bed,
    on: { bed: true },
    off: { bed: false },
  },
  {
    id: "bronze",
    vehicles: ["4runner", "tacoma"],
    source: "Toyota form",
    label: "TRD bronze wheels",
    detail: "TRD bronze alloy wheels from the Toyota form.",
    isOn: (mods) => mods.wheels === "bronze",
    on: { wheels: "bronze" },
    off: { wheels: "stock" },
  },
  {
    id: "full-rack",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Full rack",
    detail: "Prinsu and Front Runner style platform used on overland builds.",
    isOn: (mods) => mods.rack && mods.rackKind === "basket" && mods.awning,
    on: { rack: true, rackKind: "basket", awning: true },
    off: { rack: false, awning: false },
  },
  {
    id: "trail-sliders",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Trail sliders",
    detail: "Community trail angle: 20° on the 4Runner, 25° on the Tacoma.",
    isOn: (mods, vehicle) => mods.armor && mods.sliderStyle === "tube" && mods.sliderAngle === vehicle.trailAngle,
    on: (vehicle) => ({ armor: true, sliderStyle: "tube", sliderAngle: vehicle.trailAngle }),
    off: { armor: false, sliderAngle: 0 },
  },
  {
    id: "kickout",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Kick-out sliders",
    detail: "Kick-out flares ahead of the rear tire. Same trail angle.",
    isOn: (mods, vehicle) => mods.armor && mods.sliderStyle === "kickout" && mods.sliderAngle === vehicle.trailAngle,
    on: (vehicle) => ({ armor: true, sliderStyle: "kickout", sliderAngle: vehicle.trailAngle }),
    off: { armor: false, sliderAngle: 0 },
  },
  {
    id: "lift",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Lift",
    detail: "The usual overland lift, about 2–3 inches, for larger tires.",
    isOn: (mods) => mods.stance === "lifted",
    on: { stance: "lifted" },
    off: { stance: "stock" },
  },
  {
    id: "light-bar",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Light bar",
    detail: "Roof light bar from trail and overland builds.",
    isOn: (mods) => mods.lights,
    on: { lights: true },
    off: { lights: false },
  },
  {
    id: "wing",
    vehicles: ["elantra"],
    source: "Street",
    label: "Rear wing",
    detail: "Elantra N street build: deck wing.",
    isOn: (mods) => mods.rack,
    on: { rack: true },
    off: { rack: false },
  },
  {
    id: "skirts",
    vehicles: ["elantra"],
    source: "Street",
    label: "Side skirts",
    detail: "Elantra N street build: side skirts.",
    isOn: (mods) => mods.armor,
    on: { armor: true, sliderStyle: "plate", sliderAngle: 0 },
    off: { armor: false },
  },
  {
    id: "slam",
    vehicles: ["elantra"],
    source: "Street",
    label: "Slammed",
    detail: "Lowered stance used on street Elantra N builds.",
    isOn: (mods) => mods.stance === "slammed",
    on: { stance: "slammed" },
    off: { stance: "stock" },
  },
  {
    id: "trd-skid",
    vehicles: ["4runner"],
    source: "Toyota form",
    label: "TRD front skid plate",
    detail: "TRD-stamped aluminum front skid from the 2023 order sheet.",
    isOn: (mods) => mods.skid === "front",
    on: { skid: "front" },
    off: { skid: "off" },
  },
  {
    id: "full-skids",
    vehicles: ["4runner", "tacoma"],
    source: "Overland",
    label: "Underbody skids",
    detail: "Overland full skids: engine, transmission, transfer case, and fuel tank.",
    isOn: (mods) => mods.skid === "full",
    on: { skid: "full" },
    off: { skid: "off" },
  },
  {
    id: "radio",
    vehicles: ["4runner", "tacoma", "elantra", "moped"],
    source: "Inside",
    label: "Head unit",
    detail: "Aftermarket radio in the dash.",
    isOn: (mods) => mods.radio,
    on: { radio: true },
    off: { radio: false },
  },
  {
    id: "speakers",
    vehicles: ["4runner", "tacoma", "elantra", "moped"],
    source: "Inside",
    label: "Speakers",
    detail: "Upgraded door and dash speakers.",
    isOn: (mods) => mods.speakers,
    on: { speakers: true },
    off: { speakers: false },
  },
];

export function partsFor(id: string): Part[] {
  return PARTS.filter((part) => part.vehicles.includes(id));
}

export function formatUsage(value: number, unit: Unit): string {
  const shown = unit === "hours" ? value.toLocaleString(undefined, { maximumFractionDigits: 1 }) : Math.round(value).toLocaleString();
  return `${shown} ${unit}`;
}

export function remain(service: Service, usage: number, lastOverride?: number): number {
  const last = lastOverride ?? service.lastDone;
  return service.interval - (usage - last);
}

export function serviceTone(left: number, interval: number): "due" | "soon" | "ok" {
  if (left <= interval * 0.12) return "due";
  if (left <= interval * 0.35) return "soon";
  return "ok";
}

export function healthScore(vehicle: Vehicle, overrides: Record<string, number>): number {
  let penalty = 0;
  for (const service of vehicle.services) {
    const left = remain(service, vehicle.usage, overrides[service.id]);
    const tone = serviceTone(left, service.interval);
    if (tone === "due") penalty += 12;
    else if (tone === "soon") penalty += 5;
  }
  return Math.max(48, 96 - penalty);
}
