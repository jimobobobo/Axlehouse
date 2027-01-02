export type Unit = "miles" | "hours";
export type Facing = "left" | "right";
export type Scene = "crawl" | "street" | "yard" | "corner";
export type Bolt = "rack" | "armor";

export type DuePoint = { miles: number; months?: number };

export type Service = {
  id: string;
  name: string;
  interval: number;
  lastDone: number;
  months?: number;
  firstDue?: number;
  firstMonths?: number;
  once?: boolean;
  duePoints?: DuePoint[];
  intervalLabel: string;
  notes?: string;
};

export type Tone = "due" | "soon" | "ok";

export type ItemStatus = {
  last: number;
  lastDate: string | null;
  milesLeft: number;
  monthsLeft: number | null;
  mileageTone: Tone;
  timeTone: Tone | null;
  tone: Tone;
  complete: boolean;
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
  /**
   * Photo used when a tube slider product is installed on the 4Runner.
   * Step-style sliders keep the base photo. Nothing is drawn over either shot.
   */
  imageArmor?: string;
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
  { id: "baja-boss", label: "Mickey Thompson Baja Boss A/T", vehicles: ["tacoma"] },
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
      stance: "lifted",
      wheels: "black",
      armor: true,
      sliderStyle: "tube",
      sliderAngle: 0,
      tires: "baja-boss",
      grille: "trd-pro",
    };
  }
  if (vehicleId === "4runner") {
    return { ...DEFAULT_MODS, skid: "front", sliderStyle: "step" };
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

function toyota4wdServices(opts: {
  prefix: string;
  cabin: number;
  cabinMonths: number;
  spark: number;
  sparkMonths?: number;
  lastDone: Partial<Record<"oil" | "tire" | "brake" | "cabin" | "coolant", number>>;
}): Service[] {
  const { prefix, lastDone } = opts;
  return [
    {
      id: `${prefix}-oil`,
      name: "Oil change",
      interval: 10000,
      lastDone: lastDone.oil ?? 0,
      months: 12,
      intervalLabel: "Every 10,000 miles or 12 months",
      notes: "Severe condition: every 5,000 miles or 6 months for dirt roads, towing, or short trips in freezing weather.",
    },
    {
      id: `${prefix}-tire`,
      name: "Tire rotation",
      interval: 5000,
      lastDone: lastDone.tire ?? 0,
      months: 6,
      intervalLabel: "Every 5,000 miles or 6 months",
    },
    {
      id: `${prefix}-brake`,
      name: "Brake pads and discs",
      interval: 5000,
      lastDone: lastDone.brake ?? 0,
      months: 6,
      intervalLabel: "Inspect every 5,000 miles or 6 months",
    },
    {
      id: `${prefix}-brake-lines`,
      name: "Brake lines and hoses",
      interval: 15000,
      lastDone: 0,
      intervalLabel: "Inspect every 15,000 miles",
    },
    {
      id: `${prefix}-cabin`,
      name: "Cabin filter",
      interval: opts.cabin,
      lastDone: lastDone.cabin ?? 0,
      months: opts.cabinMonths,
      intervalLabel: `Replace every ${opts.cabin.toLocaleString()} miles or ${opts.cabinMonths} months`,
    },
    {
      id: `${prefix}-air`,
      name: "Engine air filter",
      interval: 30000,
      lastDone: 0,
      intervalLabel: "Replace every 30,000 miles",
      notes: "Inspect every 5,000 miles on dirt or dusty roads.",
    },
    {
      id: `${prefix}-spark`,
      name: "Spark plugs",
      interval: opts.spark,
      lastDone: 0,
      months: opts.sparkMonths,
      intervalLabel: opts.sparkMonths
        ? `Every ${opts.spark.toLocaleString()} miles or ${opts.sparkMonths} months`
        : `Every ${opts.spark.toLocaleString()} miles`,
    },
    {
      id: `${prefix}-coolant`,
      name: "Coolant replacement",
      interval: 50000,
      lastDone: lastDone.coolant ?? 0,
      months: 60,
      firstDue: 100000,
      firstMonths: 120,
      intervalLabel: "First at 100,000 miles or 120 months, then every 50,000 miles or 60 months",
    },
    {
      id: `${prefix}-shaft`,
      name: "Propeller shaft",
      interval: 15000,
      lastDone: 0,
      intervalLabel: "Grease and re-torque bolts every 15,000 miles",
      notes: "On salted roads, grease every 5,000 miles.",
    },
    {
      id: `${prefix}-diff`,
      name: "Differential oil",
      interval: 15000,
      lastDone: 0,
      intervalLabel: "Inspect front and rear every 15,000 miles",
      notes: "Replace every 15,000 miles when towing or carrying heavy loads.",
    },
    {
      id: `${prefix}-tcase`,
      name: "Transfer case oil",
      interval: 30000,
      lastDone: 0,
      intervalLabel: "Inspect every 30,000 miles",
      notes: "Replace every 30,000 miles when towing or on dirt roads.",
    },
    {
      id: `${prefix}-atf`,
      name: "Automatic transmission fluid",
      interval: 30000,
      lastDone: 0,
      intervalLabel: "Inspect every 30,000 miles",
      notes: "Replace at 60,000 and 120,000 miles only when towing or carrying heavy loads.",
    },
    {
      id: `${prefix}-belt`,
      name: "Drive belt",
      interval: 15000,
      lastDone: 0,
      firstDue: 60000,
      intervalLabel: "Inspect starting at 60,000 miles, then every 15,000 miles",
    },
  ];
}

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
    engine: "4.0L 1GR-FE V6",
    rockauto: "https://www.rockauto.com/en/catalog/toyota,2023,4runner",
    schedule: {
      found: true,
      title: "2023 Toyota 4Runner Warranty & Maintenance Guide",
      detail:
        "Normal schedule for the 4.0L 1GR-FE V6. Oil is 10,000 miles or 12 months; dirt, towing, or short cold trips move oil to 5,000 miles or 6 months. Cabin filter is 30,000 miles or 36 months. Spark plugs are 120,000 miles or 144 months. Other 4WD items match the Tacoma 3rd-gen intervals.",
      url: "https://www.toyota.com/content/dam/toyota/brochures/pdf/2023/T-MMS-234Runner.pdf",
    },
    services: toyota4wdServices({
      prefix: "4r",
      cabin: 30000,
      cabinMonths: 36,
      spark: 120000,
      sparkMonths: 144,
      lastDone: {
        oil: 31800,
        tire: 33000,
        brake: 28000,
        cabin: 25000,
      },
    }),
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
        "Normal schedule for the 3.5L 2GR-FKS V6 used on the TRD Off-Road. Oil is 10,000 miles or 12 months with 0W-20; dirt, towing, or short cold trips move oil to 5,000 miles or 6 months. Spark plugs are 60,000 miles. Cabin filter is 20,000 miles or 24 months.",
      url: "https://assets.sia.toyota.com/publications/en/omms-s/T-MMS-16Tacoma/pdf/T-MMS-16Tacoma.pdf",
    },
    services: toyota4wdServices({
      prefix: "ta",
      cabin: 20000,
      cabinMonths: 24,
      spark: 60000,
      lastDone: {
        oil: 173200,
        tire: 174200,
        brake: 170000,
        coolant: 155000,
      },
    }),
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
        "Normal Maintenance Schedule for the U.S. Elantra N. Severe use, including frequent high speed or rapid acceleration, shortens oil to 3,000 miles or 6 months. Cabin filter is 16,000 miles. Dual-clutch fluid is inspected at 24,000 and 48,000 miles.",
      url: "https://ownersmanual.hyundai.com/full_pdf/CN7N/2026/en_US",
    },
    services: [
      {
        id: "el-oil",
        name: "Oil change",
        interval: 6000,
        lastDone: 2200,
        months: 12,
        intervalLabel: "Every 6,000 miles or 12 months",
        notes: "Severe use: every 3,000 miles or 6 months.",
      },
      { id: "el-tire", name: "Tire rotation", interval: 6000, lastDone: 3400, months: 12, intervalLabel: "Every 6,000 miles or 12 months" },
      { id: "el-brake", name: "Brake inspection", interval: 6000, lastDone: 0, months: 12, intervalLabel: "Inspect every 6,000 miles or 12 months" },
      { id: "el-cabin", name: "Cabin filter", interval: 16000, lastDone: 0, intervalLabel: "Replace every 16,000 miles" },
      {
        id: "el-air-inspect",
        name: "Engine air filter inspection",
        interval: 6000,
        lastDone: 0,
        intervalLabel: "Inspect at each service",
        notes: "Hyundai lists this inspection with each scheduled service.",
      },
      { id: "el-air", name: "Engine air filter", interval: 24000, lastDone: 0, intervalLabel: "Replace every 24,000 miles" },
      { id: "el-spark", name: "Spark plugs", interval: 42000, lastDone: 0, intervalLabel: "Every 42,000 miles" },
      {
        id: "el-fluid-inspect",
        name: "Brake fluid inspection",
        interval: 6000,
        lastDone: 0,
        months: 12,
        intervalLabel: "Inspect every 6,000 miles or 12 months",
      },
      {
        id: "el-fluid",
        name: "Brake fluid",
        interval: 48000,
        lastDone: 0,
        months: 48,
        intervalLabel: "Replace every 48,000 miles or 48 months",
      },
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
        id: "el-dct",
        name: "Dual-clutch transmission fluid inspection",
        interval: 24000,
        lastDone: 0,
        duePoints: [
          { miles: 24000, months: 48 },
          { miles: 48000, months: 96 },
        ],
        intervalLabel: "Inspect at 24,000 miles or 48 months and at 48,000 miles or 96 months",
      },
      {
        id: "el-dct-severe",
        name: "Dual-clutch transmission fluid",
        interval: 56000,
        lastDone: 0,
        intervalLabel: "Replace every 56,000 miles under severe use",
        notes: "Severe-use replacement. Normal schedule inspects the fluid; it does not list this replacement.",
      },
      {
        id: "el-belt",
        name: "Drive belt",
        interval: 8000,
        lastDone: 0,
        months: 12,
        firstDue: 48000,
        firstMonths: 72,
        intervalLabel: "First inspect at 48,000 miles or 72 months, then every 8,000 miles or 12 months",
      },
      {
        id: "el-intercooler",
        name: "Intercooler hoses",
        interval: 20000,
        lastDone: 0,
        months: 24,
        firstDue: 5000,
        firstMonths: 6,
        intervalLabel: "First inspect at 5,000 miles or 6 months, then every 20,000 miles or 24 months",
      },
      {
        id: "el-valve",
        name: "Valve clearance",
        interval: 60000,
        lastDone: 0,
        months: 72,
        intervalLabel: "Inspect every 60,000 miles or 72 months",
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

export function vehiclePhoto(vehicle: Vehicle, mods: Mods): string {
  // The 4Runner slider photo is only for an installed tube slider product.
  // Step-style sliders and the stock truck keep the base photo.
  if (vehicle.id === "4runner" && mods.armor && mods.sliderStyle === "tube" && vehicle.imageArmor) return vehicle.imageArmor;
  return vehicle.image;
}

export function boltLabels(id: string): { rack: string; armor: string } {
  if (id === "elantra") return { rack: "Rear wing", armor: "Side skirts" };
  if (id === "mower") return { rack: "Cargo rack", armor: "Brush guard" };
  if (id === "moped") return { rack: "Rear rack", armor: "Crash bars" };
  if (id === "tacoma") return { rack: "Roof rack", armor: "Rhino Liner tube sliders" };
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
    id: "tube-steps",
    vehicles: ["tacoma"],
    source: "Toyota form",
    label: "Rhino Liner tube sliders",
    detail: "Rhino Liner coated tube rock sliders, straight along the rocker.",
    isOn: (mods) => mods.armor && mods.sliderStyle === "tube" && mods.sliderAngle === 0,
    on: { armor: true, sliderStyle: "tube", sliderAngle: 0 },
    off: { armor: false, sliderAngle: 0 },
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

export function lastReading(service: Service, lastOverride?: number): number {
  return lastOverride ?? service.lastDone;
}

export function nextDuePoint(service: Service, last: number): DuePoint | null {
  if (!service.duePoints?.length) return null;
  return service.duePoints.find((point) => last < point.miles) ?? null;
}

export function serviceComplete(service: Service, last: number): boolean {
  if (service.duePoints?.length) return nextDuePoint(service, last) === null;
  return Boolean(service.once && typeof service.firstDue === "number" && last >= service.firstDue);
}

export function activeInterval(service: Service, last: number): number {
  if (service.duePoints?.length) {
    const point = nextDuePoint(service, last);
    if (!point) return service.duePoints[service.duePoints.length - 1]?.miles ?? service.interval;
    const index = service.duePoints.indexOf(point);
    const previous = index > 0 ? (service.duePoints[index - 1]?.miles ?? 0) : 0;
    return Math.max(1, point.miles - previous);
  }
  if (typeof service.firstDue === "number" && last < service.firstDue) return service.firstDue;
  return service.interval;
}

export function activeMonths(service: Service, last: number): number | undefined {
  if (service.duePoints?.length) return nextDuePoint(service, last)?.months;
  if (typeof service.firstMonths === "number" && last < (service.firstDue ?? 0)) return service.firstMonths;
  return service.months;
}

export function nextDueReading(service: Service, last: number): number {
  if (service.duePoints?.length) {
    const point = nextDuePoint(service, last);
    return point ? point.miles : last;
  }
  if (service.once && typeof service.firstDue === "number" && last >= service.firstDue) return last;
  if (typeof service.firstDue === "number" && last < service.firstDue) return service.firstDue;
  return last + service.interval;
}

export function remain(service: Service, usage: number, lastOverride?: number): number {
  const last = lastReading(service, lastOverride);
  if (serviceComplete(service, last)) return service.interval;
  return nextDueReading(service, last) - usage;
}

export function serviceTone(left: number, interval: number): Tone {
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

export function monthsLeft(service: Service, lastDate: string | undefined, last: number, asOf = new Date()): number | null {
  if (!lastDate) return null;
  if (serviceComplete(service, last)) return null;
  const span = activeMonths(service, last);
  if (!span) return null;
  return span - monthsBetween(lastDate, asOf);
}

export function timeTone(service: Service, lastDate: string | undefined, last: number, asOf = new Date()): Tone | null {
  const left = monthsLeft(service, lastDate, last, asOf);
  if (left === null) return null;
  const span = activeMonths(service, last);
  if (!span) return null;
  return serviceTone(left, span);
}

export function worseTone(a: Tone, b: Tone | null): Tone {
  if (a === "due" || b === "due") return "due";
  if (a === "soon" || b === "soon") return "soon";
  return "ok";
}

export function itemStatus(
  service: Service,
  usage: number,
  lastOverride?: number,
  lastDate?: string,
  asOf = new Date(),
): ItemStatus {
  const last = lastReading(service, lastOverride);
  const complete = serviceComplete(service, last);
  const milesLeft = remain(service, usage, last);
  const mileageTone = complete ? "ok" : serviceTone(milesLeft, activeInterval(service, last));
  const date = lastDate ?? null;
  const timeLeft = monthsLeft(service, date ?? undefined, last, asOf);
  const timed = timeTone(service, date ?? undefined, last, asOf);
  return {
    last,
    lastDate: date,
    milesLeft,
    monthsLeft: timeLeft,
    mileageTone,
    timeTone: timed,
    tone: worseTone(mileageTone, timed),
    complete,
  };
}

export function healthScore(
  vehicle: Vehicle,
  overrides: Record<string, number>,
  lastDates: Record<string, string> = {},
  asOf = new Date(),
): number {
  let penalty = 0;
  for (const service of vehicle.services) {
    const status = itemStatus(service, vehicle.usage, overrides[service.id], lastDates[service.id], asOf);
    if (status.tone === "due") penalty += 12;
    else if (status.tone === "soon") penalty += 5;
  }
  return Math.max(48, 96 - penalty);
}

export function dueCountFor(
  vehicle: Vehicle,
  overrides: Record<string, number>,
  lastDates: Record<string, string> = {},
  asOf = new Date(),
): number {
  return vehicle.services.filter((service) => itemStatus(service, vehicle.usage, overrides[service.id], lastDates[service.id], asOf).tone === "due")
    .length;
}
