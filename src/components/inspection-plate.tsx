import { stations, type Face, type Station } from "@/lib/faces";
import type { Mods, Vehicle } from "@/lib/fleet";
import { viewPhoto } from "@/lib/view-photos";
import { viewLabel } from "@/lib/views";

function toneClass(tone: Station["tone"]): string {
  if (tone === "on") return "text-brass";
  if (tone === "due") return "text-amber";
  if (tone === "soon") return "text-ice";
  return "text-mute";
}

export function InspectionPhoto({ vehicle, face }: { vehicle: Vehicle; face: Face }) {
  const photo = viewPhoto(vehicle.id, face);
  if (!photo) return null;
  return <img src={photo} alt={`${viewLabel(face)} of the ${vehicle.short}`} className="h-full w-full object-cover" />;
}

export function InspectionStatus({
  vehicle,
  mods,
  done,
  usage,
  face,
  lastDates = {},
  asOf,
}: {
  vehicle: Vehicle;
  mods: Mods;
  done: Record<string, number>;
  usage: number;
  face: Face;
  lastDates?: Record<string, string>;
  asOf?: Date;
}) {
  const items = stations(vehicle, mods, done, usage, face, lastDates, asOf);
  if (!viewPhoto(vehicle.id, face) || items.length === 0) return null;
  return (
    <ul className="mt-3 space-y-2 rounded-3xl border border-white/15 bg-black/35 px-4 py-3">
      <li className="font-label text-[10px] tracking-[0.22em] text-brass uppercase">{viewLabel(face)}</li>
      {items.map((item) => (
        <li key={item.id} className="flex items-baseline justify-between gap-3">
          <p className={"text-sm " + toneClass(item.tone)}>{item.label}</p>
          <p className="text-right text-xs text-white/80">{item.detail}</p>
        </li>
      ))}
    </ul>
  );
}

export function InspectionPlate(props: {
  vehicle: Vehicle;
  mods: Mods;
  done: Record<string, number>;
  usage: number;
  face: Face;
  lastDates?: Record<string, string>;
  asOf?: Date;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-hidden">
        <InspectionPhoto vehicle={props.vehicle} face={props.face} />
      </div>
    </div>
  );
}
