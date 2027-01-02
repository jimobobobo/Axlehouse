import { lazy, Suspense, useEffect, useState } from "react";
import { SpinFallback, SpinViewer } from "@/components/spin-viewer";
import { cabinFallbackSrc, panoFor, spinSetFor } from "@/lib/spin-sets";
import type { Vehicle } from "@/lib/fleet";
import { vehiclePhoto, type Mods } from "@/lib/fleet";

const PanoViewer = lazy(() => import("@/components/pano-viewer").then((mod) => ({ default: mod.PanoViewer })));

type View360Props = {
  vehicle: Vehicle;
  mods: Mods;
  testMode: boolean;
  startFrame?: number;
  onClose: () => void;
};

export function View360({ vehicle, mods, testMode, startFrame, onClose }: View360Props) {
  const [tab, setTab] = useState<"out" | "in">("out");
  const spin = spinSetFor(vehicle.id, testMode);
  const pano = panoFor(vehicle.id, testMode);
  const exteriorFallback = vehiclePhoto(vehicle, mods);
  const cabinFallback = cabinFallbackSrc(vehicle.id);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-ink text-bone" role="dialog" aria-modal="true" aria-label={`${vehicle.short} 360 view`}>
      <header className="flex items-center justify-between gap-3 border-b border-white/15 px-3 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="font-label text-xs tracking-[0.18em] text-brass uppercase">360 view</p>
          <h2 className="truncate font-display text-3xl leading-none text-white">{vehicle.name}</h2>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 rounded-full border border-white/30 px-4 text-sm text-white">
          Close
        </button>
      </header>

      <div className="flex gap-2 px-3 py-3 sm:px-5" role="tablist" aria-label="360 sides">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "out"}
          onClick={() => setTab("out")}
          className={
            "min-h-11 rounded-full border px-4 text-sm " +
            (tab === "out" ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
          }
        >
          Outside
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "in"}
          onClick={() => setTab("in")}
          className={
            "min-h-11 rounded-full border px-4 text-sm " +
            (tab === "in" ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
          }
        >
          Inside
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        {tab === "out" ? (
          spin ? (
            <SpinViewer
              frames={spin.frames}
              startFrame={startFrame ?? spin.startFrame}
              width={spin.width}
              height={spin.height}
              fallbackSrc={exteriorFallback}
              fallbackAlt={vehicle.name}
            />
          ) : (
            <SpinFallback src={exteriorFallback} alt={vehicle.name} />
          )
        ) : pano ? (
          <Suspense
            fallback={
              <div className="grid h-full place-items-center bg-ink text-sm text-mute">Loading cabin…</div>
            }
          >
            <PanoViewer src={pano.src} />
          </Suspense>
        ) : cabinFallback ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center bg-ink px-4">
            <img src={cabinFallback} alt={`Cabin of the ${vehicle.short}`} className="max-h-[78%] max-w-full object-contain" />
            <p className="mt-4 rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm text-bone">360 cabin coming soon</p>
          </div>
        ) : (
          <div className="grid h-full place-items-center bg-ink px-6 text-center">
            <p className="rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm text-bone">360 cabin coming soon</p>
          </div>
        )}
      </div>
    </div>
  );
}
