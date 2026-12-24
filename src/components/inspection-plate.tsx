import { FACE_LABEL, stations, type Face, type Station } from "@/lib/faces";
import type { Mods, Vehicle } from "@/lib/fleet";

function toneClass(tone: Station["tone"]): string {
  if (tone === "on") return "text-gold";
  if (tone === "due") return "text-amber";
  if (tone === "soon") return "text-ice";
  return "text-mute";
}

export function InspectionPlate({
  vehicle,
  mods,
  done,
  usage,
  face,
  docked = false,
  hero = false,
}: {
  vehicle: Vehicle;
  mods: Mods;
  done: Record<string, number>;
  usage: number;
  face: Face;
  docked?: boolean;
  hero?: boolean;
}) {
  const items = stations(vehicle, mods, done, usage, face);
  return (
    <div className="pointer-events-none absolute inset-0">
      <aside
        className={
          "inspect-card absolute z-10 max-w-[13.5rem] px-3 py-3 sm:max-w-xs sm:px-4 " +
          (hero ? "top-3 right-3" : docked ? "top-28 right-4 sm:top-32 sm:right-[min(29.5rem,94vw)]" : "top-28 right-4 sm:top-32 sm:right-8")
        }
      >
        <p className="font-condensed text-[11px] tracking-[0.28em] text-gold uppercase">{FACE_LABEL[face]} inspect</p>
        <ul className="mt-2 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="border-l border-gold/40 pl-3">
              <p className={"text-sm " + toneClass(item.tone)}>{item.label}</p>
              <p className="text-xs text-mute">{item.detail}</p>
            </li>
          ))}
        </ul>
      </aside>
      <p className="sr-only">
        {FACE_LABEL[face]} inspection of the {vehicle.short}
      </p>
    </div>
  );
}
