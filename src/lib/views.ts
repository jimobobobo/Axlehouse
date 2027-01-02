import type { Face } from "@/lib/faces";
import { spinSetFor } from "@/lib/spin-sets";
import { viewPhoto } from "@/lib/view-photos";

export type StripItem =
  | { id: "360"; kind: "spin"; label: "360"; frame: number }
  | { id: Face; kind: "photo"; label: string; frame?: number }
  | { id: Face; kind: "spin-angle"; label: string; frame: number };

const PHOTO_FACES: { face: Face; label: string }[] = [
  { face: "cabin", label: "Cabin" },
  { face: "engine", label: "Engine" },
  { face: "bottom", label: "Underbody" },
  { face: "chassis", label: "Chassis" },
  { face: "trunk", label: "Trunk" },
];

export function hasSpinFrames(vehicleId: string, testMode: boolean): boolean {
  return spinSetFor(vehicleId, testMode) !== null;
}

export function photoFacesFor(vehicleId: string): Face[] {
  const faces: Face[] = ["side"];
  for (const item of PHOTO_FACES) {
    if (viewPhoto(vehicleId, item.face)) faces.push(item.face);
  }
  return faces;
}

export function stripItemsFor(vehicleId: string, testMode: boolean): StripItem[] {
  const items: StripItem[] = [{ id: "360", kind: "spin", label: "360", frame: 18 }];
  const spin = hasSpinFrames(vehicleId, testMode);
  if (spin) {
    items.push({ id: "front", kind: "spin-angle", label: "Front", frame: 0 });
    items.push({ id: "side", kind: "spin-angle", label: "Side", frame: 18 });
    items.push({ id: "rear", kind: "spin-angle", label: "Back", frame: 12 });
  } else {
    items.push({ id: "side", kind: "photo", label: "Side" });
  }
  for (const item of PHOTO_FACES) {
    if (viewPhoto(vehicleId, item.face)) {
      items.push({ id: item.face, kind: "photo", label: item.label });
    }
  }
  return items;
}

export function viewLabel(face: Face): string {
  if (face === "side") return "Side";
  if (face === "front") return "Front";
  if (face === "rear") return "Back";
  if (face === "bottom") return "Underbody";
  if (face === "cabin") return "Cabin";
  if (face === "engine") return "Engine";
  if (face === "chassis") return "Chassis";
  if (face === "trunk") return "Trunk";
  if (face === "top") return "Top";
  return face;
}
