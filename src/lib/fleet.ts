export type Unit = "miles" | "hours";
export type Facing = "left" | "right";
export type Scene = "crawl" | "street" | "yard" | "corner";
export type Bolt = "rack" | "armor";

export type Service = {
  id: string;
  name: string;
  interval: number;
  lastDone: number;
  months?: number;
  firstDue?: number;
  firstMonths?: number;
  once?: boolean;
  intervalLabel: string;
};

export type ScheduleSource = {
  found: boolean;
  title: string;
  detail: string;
  url: string | null;
};

export type Vehicle = {
  id: string;
  name: string;
  short: string;
  year: number;
  make: string;
  model: string;
  engine: string | null;
  usage: number;
  unit: Unit;
  image: string;
  facing: Facing;
  scene: Scene;
  trailAngle: number;
  mpg: string;
  fuel: string;
  rockauto: string | null;
  schedule: ScheduleSource;
  services: Service[];
};

export type PaintId = "stock" | "cement" | "army" | "midnight" | "pearl" | "solar" | "bronze";
export type WheelId = "stock" | "black" | "bronze" | "silver";
export type SliderStyle = "tube" | "plate" | "step" | "kickout";
export type Stance = "slammed" | "stock" | "lifted";

export type RackKind = "crossbars" | "basket";

export type Skid = "off" | "front" | "full";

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
  radio: false,
  speakers: false,
};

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
    facing: "left",
    scene: "crawl",
    trailAngle: 20,
    mpg: "17 combined",
    fuel: "Regular",
    engine: "4.0L 1GR-FE V6",
    rockauto: "https://www.rockauto.com/en/catalog/toyota,2023,4runner",
    schedule: {
      found: true,
      title: "2023 Toyota 4Runner Warranty & Maintenance Guide",
      detail:
        "Normal schedule. Toyota lists service every 5,000 miles or 6 months. Oil is 10,000 miles or 12 months with 0W-20; dirt, towing, or short cold trips move oil to 5,000 miles or 6 months.",
      url: "https://www.toyota.com/content/dam/toyota/brochures/pdf/2023/T-MMS-234Runner.pdf",
    },
    services: [
      { id: "4r-oil", name: "Oil change", interval: 10000, lastDone: 31800, months: 12, intervalLabel: "Every 10,000 miles or 12 months" },
      { id: "4r-tire", name: "Tire rotation", interval: 5000, lastDone: 33000, months: 6, intervalLabel: "Every 5,000 miles or 6 months" },
      { id: "4r-brake", name: "Brake inspection", interval: 5000, lastDone: 28000, months: 6, intervalLabel: "Every 5,000 miles or 6 months" },
      { id: "4r-cabin", name: "Cabin filter", interval: 30000, lastDone: 25000, months: 36, intervalLabel: "Every 30,000 miles or 36 months" },
      { id: "4r-air", name: "Engine air filter", interval: 30000, lastDone: 0, months: 36, intervalLabel: "Every 30,000 miles or 36 months" },
      {
        id: "4r-coolant",
        name: "Coolant replacement",
        interval: 50000,
        lastDone: 0,
        months: 60,
        firstDue: 100000,
        firstMonths: 120,
        intervalLabel: "First at 100,000 miles or 120 months, then every 50,000 miles or 60 months",
      },
      { id: "4r-spark", name: "Spark plugs", interval: 120000, lastDone: 0, months: 144, intervalLabel: "Every 120,000 miles or 144 months" },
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
    engine: "3.5L 2GR-FKS V6",
    rockauto: "https://www.rockauto.com/en/catalog/toyota,2016,tacoma",
    schedule: {
      found: true,
      title: "2016 Toyota Tacoma Warranty & Maintenance Guide",
      detail:
        "Normal schedule for the 3.5L 2GR-FKS V6 used on the TRD Off-Road. Oil is 10,000 miles or 12 months with 0W-20; dirt, towing, or short cold trips move oil to 5,000 miles or 6 months.",
      url: "https://assets.sia.toyota.com/publications/en/omms-s/T-MMS-16Tacoma/pdf/T-MMS-16Tacoma.pdf",
    },
    services: [
      { id: "ta-oil", name: "Oil change", interval: 10000, lastDone: 173200, months: 12, intervalLabel: "Every 10,000 miles or 12 months" },
      { id: "ta-tire", name: "Tire rotation", interval: 5000, lastDone: 174200, months: 6, intervalLabel: "Every 5,000 miles or 6 months" },
      { id: "ta-brake", name: "Brake inspection", interval: 5000, lastDone: 170000, months: 6, intervalLabel: "Every 5,000 miles or 6 months" },
      { id: "ta-cabin", name: "Cabin filter", interval: 20000, lastDone: 0, months: 24, intervalLabel: "Every 20,000 miles or 24 months" },
      { id: "ta-air", name: "Engine air filter", interval: 30000, lastDone: 0, months: 36, intervalLabel: "Every 30,000 miles or 36 months" },
      {
        id: "ta-coolant",
        name: "Coolant replacement",
        interval: 50000,
        lastDone: 155000,
        months: 60,
        firstDue: 100000,
        firstMonths: 120,
        intervalLabel: "First at 100,000 miles or 120 months, then every 50,000 miles or 60 months",
      },
      { id: "ta-spark", name: "Spark plugs", interval: 60000, lastDone: 0, months: 72, intervalLabel: "Every 60,000 miles or 72 months" },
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
    engine: "2.0L turbo",
    rockauto: "https://www.rockauto.com/en/catalog/hyundai,2026,elantra",
    schedule: {
      found: true,
      title: "2026 Hyundai Elantra N Owner's Manual",
      detail:
        "Normal Maintenance Schedule for the U.S. Elantra N. Severe use, including frequent high speed or rapid acceleration, shortens oil to 3,000 miles or 6 months.",
      url: "https://ownersmanual.hyundai.com/full_pdf/CN7N/2026/en_US",
    },
    services: [
      { id: "el-oil", name: "Oil change", interval: 6000, lastDone: 2200, months: 12, intervalLabel: "Every 6,000 miles or 12 months" },
      { id: "el-tire", name: "Tire rotation", interval: 6000, lastDone: 3400, months: 12, intervalLabel: "Every 6,000 miles or 12 months" },
      { id: "el-brake", name: "Brake inspection", interval: 6000, lastDone: 0, months: 12, intervalLabel: "Every 6,000 miles or 12 months" },
      { id: "el-cabin", name: "Cabin filter", interval: 12000, lastDone: 0, months: 24, intervalLabel: "Every 12,000 miles or 24 months" },
      { id: "el-air", name: "Engine air filter", interval: 24000, lastDone: 0, months: 48, intervalLabel: "Replace every 24,000 miles or 48 months" },
      { id: "el-spark", name: "Spark plugs", interval: 42000, lastDone: 0, intervalLabel: "Every 42,000 miles" },
      {
        id: "el-coolant",
        name: "Coolant replacement",
        interval: 24000,
        lastDone: 0,
        months: 24,
        firstDue: 120000,
        firstMonths: 120,
        intervalLabel: "First at 120,000 miles or 120 months, then every 24,000 miles or 24 months",
      },
      {
        id: "el-fluid",
        name: "Brake fluid",
        interval: 48000,
        lastDone: 0,
        months: 48,
        intervalLabel: "Replace every 48,000 miles or 48 months",
      },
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
    engine: null,
    rockauto: null,
    schedule: {
      found: true,
      title: "John Deere 100 Series operator's manual",
      detail:
        "The garage lists a 2026 John Deere mower and the photos match a 100 Series lawn tractor, but the exact model is not recorded. Intervals below are the shared 100 Series schedule: 8-hour initial service, 25-hour lubrication, then yearly or every 50 hours.",
      url: "https://pdf.lowes.com/productdocuments/8f733691-ca43-4721-b7d6-33c9201c9807/82368983.pdf",
    },
    services: [
      { id: "mo-lube8", name: "Initial lubrication", interval: 8, lastDone: 0, firstDue: 8, once: true, intervalLabel: "Initial service at 8 hours" },
      { id: "mo-lube", name: "Deck and axle lubrication", interval: 25, lastDone: 0, intervalLabel: "Every 25 hours" },
      { id: "mo-oil", name: "Oil change", interval: 50, lastDone: 0, months: 12, intervalLabel: "Yearly or every 50 hours" },
      { id: "mo-blade", name: "Blade sharpening", interval: 50, lastDone: 0, months: 12, intervalLabel: "Yearly or every 50 hours" },
      { id: "mo-air", name: "Air filter", interval: 50, lastDone: 0, months: 12, intervalLabel: "Yearly or every 50 hours" },
      { id: "mo-fuel", name: "Fuel filter", interval: 50, lastDone: 0, months: 12, intervalLabel: "Yearly or every 50 hours" },
      { id: "mo-spark", name: "Spark plug", interval: 50, lastDone: 0, months: 12, intervalLabel: "Yearly or every 50 hours" },
      { id: "mo-valve", name: "Valve clearance", interval: 200, lastDone: 0, intervalLabel: "Every 200 hours" },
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
    engine: null,
    rockauto: null,
    schedule: {
      found: false,
      title: "Manufacturer schedule not found",
      detail:
        "This 2019 used moped has no make, model, or engine on file, and the garage photos do not identify one machine. A factory schedule cannot be applied. The hour items below are the previous Axlehouse shop intervals, not a manufacturer recommendation.",
      url: null,
    },
    services: [
      { id: "mp-oil", name: "Oil change", interval: 10, lastDone: 0, intervalLabel: "Shop interval: every 10 hours" },
      { id: "mp-brake", name: "Brake check", interval: 15, lastDone: 2, intervalLabel: "Shop interval: every 15 hours" },
      { id: "mp-tire", name: "Tire inspection", interval: 20, lastDone: 0, intervalLabel: "Shop interval: every 20 hours" },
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
    isOn: (mods) => mods.armor && mods.sliderStyle === "tube" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "tube", sliderAngle: 0 },
    off: { armor: false, sliderAngle: 0 },
  },
  {
    id: "boards",
    vehicles: ["4runner", "tacoma"],
    source: "Toyota form",
    label: "Running boards",
    detail: "4Runner running boards, or Tacoma cast-aluminum boards.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "step" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "step", sliderAngle: 0 },
    off: { armor: false },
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
    label: "TRD skid",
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

export function lastReading(service: Service, lastOverride?: number): number {
  return lastOverride ?? service.lastDone;
}

export function activeInterval(service: Service, last: number): number {
  if (typeof service.firstDue === "number" && last < service.firstDue) return service.firstDue;
  return service.interval;
}

export function nextDueReading(service: Service, last: number): number {
  if (service.once && typeof service.firstDue === "number" && last >= service.firstDue) return last;
  if (typeof service.firstDue === "number" && last < service.firstDue) return service.firstDue;
  return last + service.interval;
}

export function remain(service: Service, usage: number, lastOverride?: number): number {
  const last = lastReading(service, lastOverride);
  if (service.once && typeof service.firstDue === "number" && last >= service.firstDue) {
    return service.interval;
  }
  return nextDueReading(service, last) - usage;
}

export function serviceTone(left: number, interval: number): "due" | "soon" | "ok" {
  if (left <= interval * 0.12) return "due";
  if (left <= interval * 0.35) return "soon";
  return "ok";
}

export function monthsBetween(fromIso: string, to = new Date()): number {
  const [year, month, day] = fromIso.split("-").map(Number);
  if (!year || !month || !day) return 0;
  const start = new Date(year, month - 1, day);
  let months = (to.getFullYear() - start.getFullYear()) * 12 + (to.getMonth() - start.getMonth());
  if (to.getDate() < start.getDate()) months -= 1;
  return Math.max(0, months);
}

export function timeTone(service: Service, lastDate: string | undefined, last: number): "due" | "soon" | "ok" | null {
  if (!lastDate) return null;
  const span = typeof service.firstMonths === "number" && last < (service.firstDue ?? 0) ? service.firstMonths : service.months;
  if (!span) return null;
  const used = monthsBetween(lastDate);
  const left = span - used;
  return serviceTone(left, span);
}

export function worseTone(a: "due" | "soon" | "ok", b: "due" | "soon" | "ok" | null): "due" | "soon" | "ok" {
  if (a === "due" || b === "due") return "due";
  if (a === "soon" || b === "soon") return "soon";
  return "ok";
}

export function healthScore(
  vehicle: Vehicle,
  overrides: Record<string, number>,
  lastDates: Record<string, string> = {},
): number {
  let penalty = 0;
  for (const service of vehicle.services) {
    const last = lastReading(service, overrides[service.id]);
    const left = remain(service, vehicle.usage, last);
    const tone = worseTone(serviceTone(left, activeInterval(service, last)), timeTone(service, lastDates[service.id], last));
    if (tone === "due") penalty += 12;
    else if (tone === "soon") penalty += 5;
  }
  return Math.max(48, 96 - penalty);
}
