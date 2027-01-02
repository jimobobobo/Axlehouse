import type { Face } from "@/lib/faces";

const VIEW_PHOTOS: Record<string, Partial<Record<Face, string>>> = {
  "4runner": {
    cabin: "/fleet/4runner-cabin.jpg",
    engine: "/fleet/4runner-engine.jpg",
    // *-chassis.jpg is a side wheel/suspension shot, not a full underbody.
    // The real full underbody photo is *-bottom.jpg.
    chassis: "/fleet/4runner-bottom.jpg",
    bottom: "/fleet/4runner-bottom.jpg",
  },
  tacoma: {
    cabin: "/fleet/tacoma-cabin.jpg",
    engine: "/fleet/tacoma-engine.jpg",
    chassis: "/fleet/tacoma-bottom.jpg",
    bottom: "/fleet/tacoma-bottom.jpg",
  },
  elantra: {
    cabin: "/fleet/elantra-cabin.jpg",
    engine: "/fleet/elantra-engine.jpg",
    trunk: "/fleet/elantra-trunk.jpg",
  },
};

export function viewPhoto(vehicleId: string, face: Face): string | null {
  return VIEW_PHOTOS[vehicleId]?.[face] ?? null;
}
