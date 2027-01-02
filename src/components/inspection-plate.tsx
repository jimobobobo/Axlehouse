import { FACE_LABEL, stations, type Face, type Station } from "@/lib/faces";
import type { Mods, Vehicle } from "@/lib/fleet";
import { viewPhoto } from "@/lib/view-photos";

function toneClass(tone: Station["tone"]): string {
  if (tone === "on") return "text-brass";
  if (tone === "due") return "text-amber";
  if (tone === "soon") return "text-ice";
  return "text-mute";
}

function Shape({ face, kind }: { face: Face; kind: "truck" | "car" | "other" }) {
  const stroke = "#e0b15a";
  const body = kind === "truck" ? "#2a2420" : kind === "car" ? "#1c1c20" : "#242820";
  if (face === "top") {
    return (
      <g>
        <rect x="150" y="70" width="340" height="180" rx="36" fill={body} stroke={stroke} />
        <rect x="230" y="110" width="180" height="90" rx="8" fill="#12100e" stroke={stroke} />
      </g>
    );
  }
  if (face === "bottom") {
    return (
      <g>
        <rect x="170" y="60" width="28" height="240" rx="8" fill="#1c1814" stroke={stroke} />
        <rect x="442" y="60" width="28" height="240" rx="8" fill="#1c1814" stroke={stroke} />
        <rect x="210" y="90" width="220" height="50" rx="6" fill="#12100e" stroke={stroke} />
        <rect x="210" y="155" width="220" height="40" rx="6" fill="#12100e" stroke={stroke} />
        <rect x="210" y="210" width="220" height="50" rx="6" fill="#12100e" stroke={stroke} />
      </g>
    );
  }
  if (face === "cabin") {
    return (
      <g>
        <rect x="80" y="70" width="480" height="200" rx="16" fill={body} stroke={stroke} />
        <rect x="230" y="100" width="180" height="70" rx="8" fill="#0e0c0a" stroke={stroke} />
        <circle cx="160" cy="200" r="22" fill="#12100e" stroke={stroke} />
        <circle cx="480" cy="200" r="22" fill="#12100e" stroke={stroke} />
      </g>
    );
  }
  if (face === "engine") {
    return (
      <g>
        <rect x="90" y="50" width="460" height="250" rx="18" fill={body} stroke={stroke} />
        <rect x="160" y="110" width="140" height="90" rx="10" fill="#12100e" stroke={stroke} />
        <circle cx="420" cy="150" r="36" fill="#12100e" stroke={stroke} />
        <rect x="200" y="230" width="240" height="28" rx="6" fill="#12100e" stroke={stroke} />
      </g>
    );
  }
  if (face === "chassis") {
    return (
      <g>
        <rect x="120" y="80" width="400" height="16" rx="6" fill="#1c1814" stroke={stroke} />
        <rect x="120" y="250" width="400" height="16" rx="6" fill="#1c1814" stroke={stroke} />
        <rect x="150" y="96" width="14" height="154" fill="#1c1814" stroke={stroke} />
        <rect x="470" y="96" width="14" height="154" fill="#1c1814" stroke={stroke} />
        <circle cx="180" cy="170" r="28" fill="none" stroke={stroke} />
        <circle cx="450" cy="170" r="28" fill="none" stroke={stroke} />
      </g>
    );
  }
  const nose = face === "rear" ? 0 : 1;
  return (
    <g>
      <rect x="120" y="90" width="400" height="150" rx={kind === "car" ? 28 : 16} fill={body} stroke={stroke} />
      <path d={nose ? "M180 90 L250 40 H390 L460 90" : "M180 90 H460 L400 40 H240 Z"} fill="#12100e" stroke={stroke} />
      <circle cx="190" cy="250" r="32" fill="#12100e" stroke={stroke} />
      <circle cx="450" cy="250" r="32" fill="#12100e" stroke={stroke} />
    </g>
  );
}

export function InspectionPlate({
  vehicle,
  mods,
  done,
  usage,
  face,
  lastDates = {},
  asOf,
  installed = [],
}: {
  vehicle: Vehicle;
  mods: Mods;
  done: Record<string, number>;
  usage: number;
  face: Face;
  lastDates?: Record<string, string>;
  asOf?: Date;
  installed?: string[];
}) {
  const kind = vehicle.id === "elantra" ? "car" : vehicle.id === "4runner" || vehicle.id === "tacoma" ? "truck" : "other";
  const items = stations(vehicle, mods, done, usage, face, lastDates, asOf, installed);
  const photo = viewPhoto(vehicle.id, face);
  const label = `${FACE_LABEL[face]} of the ${vehicle.short}`;

  if (photo) {
    return (
      <div className="relative h-full overflow-hidden bg-black">
        <img src={photo} alt={label} className="h-full w-full object-cover" />
        <ul className="absolute inset-x-0 bottom-0 space-y-1 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pt-10 pb-2">
          <li className="font-label text-[10px] tracking-[0.22em] text-brass uppercase">{FACE_LABEL[face]}</li>
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3">
              <p className={"text-xs " + toneClass(item.tone)}>{item.label}</p>
              <p className="truncate text-right text-[11px] text-white/80">{item.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="grid h-full grid-cols-1 overflow-hidden bg-black/35 sm:grid-cols-[1.3fr_0.9fr]">
      <svg viewBox="0 0 640 360" className="h-full min-h-40 w-full" role="img" aria-label={label}>
        <Shape face={face} kind={kind} />
      </svg>
      <ul className="space-y-2 overflow-auto px-4 py-4">
        <li className="font-label text-xs tracking-[0.22em] text-brass uppercase">{FACE_LABEL[face]}</li>
        {items.map((item) => (
          <li key={item.id}>
            <p className={"text-sm " + toneClass(item.tone)}>{item.label}</p>
            <p className="text-xs text-mute">{item.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
