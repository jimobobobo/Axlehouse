import type { Face } from "@/lib/faces";

export type DeskGroup = "Outlanders" | "Sports" | "Shop" | "Open";

export type DeskProject = {
  id: string;
  group: DeskGroup;
  title: string;
  note: string;
  vehicleId?: string;
  panel?: "lot" | "health";
  face?: Face;
};

export const DESK_GROUPS: DeskGroup[] = ["Outlanders", "Sports", "Shop", "Open"];

export const DESK_PROJECTS: DeskProject[] = [
  {
    id: "4runner-trail",
    group: "Outlanders",
    title: "4Runner on the obstacle",
    note: "Trail sliders at 20°, basket rack, light bar, and full underbody skids.",
    vehicleId: "4runner",
    panel: "lot",
    face: "side",
  },
  {
    id: "tacoma-form",
    group: "Outlanders",
    title: "Tacoma from the Toyota form",
    note: "Rhino Liner tube sliders, Bilstein 5100 lift, black wheels, and Baja Boss A/T tires.",
    vehicleId: "tacoma",
    panel: "lot",
    face: "rear",
  },
  {
    id: "skids",
    group: "Outlanders",
    title: "Underbody and chassis",
    note: "Bottom view for skid plates. Chassis view for brakes, tires, and the lift.",
    vehicleId: "4runner",
    panel: "lot",
    face: "bottom",
  },
  {
    id: "elantra-street",
    group: "Sports",
    title: "Elantra N on the street",
    note: "Black car, rear wing, side skirts, and the slammed stance.",
    vehicleId: "elantra",
    panel: "lot",
    face: "side",
  },
  {
    id: "elantra-cabin",
    group: "Sports",
    title: "Cabin audio",
    note: "Head unit and speakers, checked from the inside view.",
    vehicleId: "elantra",
    panel: "lot",
    face: "cabin",
  },
  {
    id: "mower-hours",
    group: "Shop",
    title: "Mower hour meter",
    note: "8.5 hours. Oil, blades, and the air filter hang off that reading.",
    vehicleId: "mower",
    panel: "health",
    face: "side",
  },
  {
    id: "moped",
    group: "Shop",
    title: "Moped in the corner",
    note: "Lean angle, crash bars, and the rear rack.",
    vehicleId: "moped",
    panel: "lot",
    face: "side",
  },
  {
    id: "name",
    group: "Open",
    title: "Garage name",
    note: "Still Axlehouse. The brief is a garage for outlanders and sports-car people. The name is not set.",
  },
];
