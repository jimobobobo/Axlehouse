import { useEffect, useState } from "react";
import { prepareVehicleArt } from "@/lib/build-card-art";
import { cardCopy, vehicleById, type BuildSnapshot } from "@/lib/build-share";

export function BuildCard({ snapshot }: { snapshot: BuildSnapshot }) {
  const vehicle = vehicleById(snapshot.vehicleId);
  const copy = cardCopy(snapshot);
  const [art, setArt] = useState<string | null>(null);

  useEffect(() => {
    if (!vehicle) return;
    let gone = false;
    prepareVehicleArt(vehicle, snapshot.mods)
      .then((canvas) => {
        if (!gone) setArt(canvas.toDataURL("image/png"));
      })
      .catch(() => {
        if (!gone) setArt(null);
      });
    return () => {
      gone = true;
    };
  }, [vehicle, snapshot.mods]);

  if (!vehicle || !copy) {
    return (
      <div className="rounded-3xl border border-[#3a2c1c] bg-[#16110c] p-6 text-sm text-[#c9c0b2]">
        This build card could not be opened.
      </div>
    );
  }

  return (
    <article
      className="relative mx-auto flex w-full max-w-[420px] flex-col overflow-hidden rounded-[28px] border border-[#5a4324] bg-[#120e0c] text-white shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
      aria-label={`${vehicle.name} build card`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(224,177,90,0.18),transparent_58%),linear-gradient(180deg,#1c140e_0%,#120e0c_46%,#0b0908_100%)]" />
      <div className="absolute inset-x-[12%] top-[42%] h-16 rounded-[100%] bg-brass/15 blur-2xl" />

      <header className="relative px-5 pt-5">
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.22em] text-brass">
          <span>AXLEHOUSE</span>
          <span>BUILD CARD</span>
        </div>
        <h2 className="mt-4 text-[24px] leading-tight font-semibold tracking-tight text-white">{copy.name}</h2>
        <p className="mt-2 text-sm text-[#f0d7a4]">{copy.paint}</p>
      </header>

      <div className="relative mx-3 flex min-h-[220px] items-center justify-center py-2">
        {art ? (
          <img
            src={art}
            alt={vehicle.name}
            className="max-h-64 max-w-full object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)]"
          />
        ) : (
          <div className="h-20 w-40 animate-pulse rounded-full bg-white/10" />
        )}
      </div>

      <footer className="relative px-4 pb-4">
        <div className="rounded-2xl border border-[#5a4324] bg-[#1a140f]/92 px-4 py-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="text-white">{copy.mileage}</p>
            <p className={copy.serviceDue ? "text-right text-amber" : "text-right text-[#f0d7a4]"}>
              Next: {copy.nextService}
            </p>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {copy.tags.map((tag) => (
              <li
                key={tag}
                className="max-w-full rounded-full border border-brass/40 bg-brass/10 px-2.5 py-1 text-[11px] leading-snug break-words text-[#f6f3ee]"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-center text-[11px] tracking-wide text-[#c9c0b2]">Shared from Axlehouse</p>
      </footer>
    </article>
  );
}
