import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  MapPin,
  Moon,
  Snowflake,
  Sun,
  Wrench,
} from "lucide-react";
import { GarageStage } from "@/components/garage-stage";
import { InspectionPlate } from "@/components/inspection-plate";
import { ShareBuild } from "@/components/share-build";
import { FACE_LABEL, INSIDE, OUTSIDE, type Face } from "@/lib/faces";
import {
  GRILLES,
  PAINTS,
  TIRES,
  WHEELS,
  boltLabels,
  fleet,
  formatUsage,
  healthScore,
  partApply,
  partsFor,
  remain,
  serviceTone,
  startingMods,
  type Mods,
  type PartSource,
  type Stance,
  type Vehicle,
} from "@/lib/fleet";
import { DESK_GROUPS, DESK_PROJECTS, type DeskProject } from "@/lib/desk";
import { ICE_LOT, fetchWeather, placeLabel, searchPlaces, type PlaceHit, type WeatherNow } from "@/lib/weather";

const STORE_KEY = "axlehouse-lot";

type Saved = {
  vehicleId: string;
  mods: Record<string, Mods>;
  done: Record<string, number>;
  usage: Record<string, number>;
  place: { name: string; lat: number; lon: number } | null;
};

function weatherIcon(weather: WeatherNow) {
  const className = "size-4 text-ice";
  if (weather.kind === "ice") return <Snowflake className={className} />;
  if (weather.kind === "snow") return <CloudSnow className={className} />;
  if (weather.kind === "storm") return <CloudLightning className={className} />;
  if (weather.kind === "rain") return <CloudRain className={className} />;
  if (weather.kind === "fog") return <CloudFog className={className} />;
  if (weather.kind === "night") return <Moon className={className} />;
  if (weather.kind === "clear") return <Sun className={className} />;
  return <Cloud className={className} />;
}

function lookLine(vehicle: Vehicle, mods: Mods): string {
  const bolts = boltLabels(vehicle.id);
  const bits: string[] = [];
  const paint = PAINTS.find((p) => p.id === mods.paint);
  if (mods.paint !== "stock" && paint) bits.push(`${paint.label} paint`);
  if (mods.tint === 0.45) bits.push("tint");
  if (mods.tint === 0.75) bits.push("limo tint");
  if (mods.stance === "lifted") bits.push("lifted");
  if (mods.stance === "slammed") bits.push("slammed");
  const wheel = WHEELS.find((w) => w.id === mods.wheels);
  if (mods.wheels !== "stock" && wheel) bits.push(`${wheel.label.toLowerCase()} wheels`);
  if (mods.lights) bits.push("light bar");
  if (mods.rack) bits.push(mods.rackKind === "basket" ? "basket rack" : bolts.rack.toLowerCase());
  if (mods.awning) bits.push("awning");
  if (mods.bed) bits.push("bed extender");
  if (mods.armor) {
    if (vehicle.id === "tacoma" && mods.sliderStyle === "step") bits.push("Cali Raised step rock sliders");
    else {
      const angle = mods.sliderAngle ? ` ${mods.sliderAngle}°` : "";
      bits.push(`${bolts.armor.toLowerCase()}${angle}`);
    }
  }
  if (mods.skid === "front") bits.push("TRD front skid plate");
  if (mods.skid === "full") bits.push("underbody skids");
  if (mods.tires === "baja-boss") bits.push("Mickey Thompson Baja Boss tires");
  if (mods.tires === "wildpeak") bits.push("Falken Wildpeak A/T4W tires");
  if (mods.grille === "trd-pro") bits.push("TRD Pro grille");
  return bits.length ? bits.join(" · ") : "Stock, nothing bolted on";
}

export function GarageApp() {
  const [vehicleId, setVehicleId] = useState(fleet[0]?.id ?? "4runner");
  const [modsById, setModsById] = useState<Record<string, Mods>>({});
  const [done, setDone] = useState<Record<string, number>>({});
  const [usageById, setUsageById] = useState<Record<string, number>>({});
  const [editingUsage, setEditingUsage] = useState(false);
  const [usageDraft, setUsageDraft] = useState("");
  const [weather, setWeather] = useState<WeatherNow>(ICE_LOT);
  const [note, setNote] = useState("Showing the ice outside.");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [finding, setFinding] = useState(false);
  const [panel, setPanel] = useState<"lot" | "health" | "desk">("desk");
  const [shell, setShell] = useState<"out" | "in">("out");
  const [outside, setOutside] = useState<Face>("side");
  const [inside, setInside] = useState<Face>("cabin");
  const [ready, setReady] = useState(false);
  const face = shell === "out" ? outside : inside;

  const vehicle = fleet.find((v) => v.id === vehicleId) ?? fleet[0]!;
  const usage = usageById[vehicle.id] ?? vehicle.usage;
  const live = { ...vehicle, usage };
  const mods = { ...startingMods(vehicle.id), ...(modsById[vehicle.id] ?? {}) };
  const bolts = boltLabels(vehicle.id);
  const score = healthScore(live, done);

  useEffect(() => {
    let saved: Saved | null = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) saved = JSON.parse(raw) as Saved;
    } catch {
      saved = null;
    }
    if (saved?.vehicleId && fleet.some((v) => v.id === saved.vehicleId)) setVehicleId(saved.vehicleId);
    if (saved?.mods) {
      const migrated: Record<string, Mods> = { ...saved.mods };
      for (const rig of fleet) {
        const current = migrated[rig.id];
        if (current && (current.tires == null || current.grille == null)) {
          migrated[rig.id] = rig.id === "tacoma" || rig.id === "4runner" ? startingMods(rig.id) : { ...startingMods(rig.id), ...current };
        }
      }
      setModsById(migrated);
    }
    if (saved?.done) setDone(saved.done);
    if (saved?.usage) setUsageById(saved.usage);
    setReady(true);

    const apply = (lat: number, lon: number, name: string) => {
      fetchWeather(lat, lon, name)
        .then((next) => {
          setWeather(next);
          setNote(next.live ? "Live conditions behind the vehicle." : "");
        })
        .catch(() => {
          setNote("Weather service missed. The lot stays on ice.");
        });
    };

    if (saved?.place) {
      apply(saved.place.lat, saved.place.lon, saved.place.name);
      return;
    }
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => apply(pos.coords.latitude, pos.coords.longitude, "Near you"),
      () => setNote("Location is off, so the lot is showing the ice outside."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  }, []);

  useEffect(() => {
    if (!ready) return;
    const previous = readSaved();
    const next: Saved = {
      vehicleId,
      mods: modsById,
      done,
      usage: usageById,
      place: previous.place ?? null,
    };
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
  }, [ready, vehicleId, modsById, done, usageById]);

  function patch(partial: Partial<Mods>) {
    setModsById((current) => ({
      ...current,
      [vehicle.id]: { ...startingMods(vehicle.id), ...(current[vehicle.id] ?? {}), ...partial },
    }));
  }

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    setFinding(true);
    try {
      setHits(await searchPlaces(q));
    } finally {
      setFinding(false);
    }
  }

  function choosePlace(hit: PlaceHit) {
    const name = placeLabel(hit);
    const saved = readSaved();
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        ...saved,
        vehicleId,
        mods: modsById,
        done,
        usage: usageById,
        place: { name, lat: hit.latitude, lon: hit.longitude },
      } satisfies Saved),
    );
    setHits([]);
    setQuery("");
    fetchWeather(hit.latitude, hit.longitude, name)
      .then((next) => {
        setWeather(next);
        setNote("Live conditions behind the vehicle.");
      })
      .catch(() => setNote("That place did not return weather. Ice stays up."));
  }

  function openProject(project: DeskProject) {
    if (!project.vehicleId) return;
    setVehicleId(project.vehicleId);
    setEditingUsage(false);
    if (project.face) {
      if (INSIDE.includes(project.face)) {
        setShell("in");
        setInside(project.face);
      } else {
        setShell("out");
        setOutside(project.face);
      }
    }
    setPanel(project.panel ?? "lot");
  }

  function saveUsage(event: FormEvent) {
    event.preventDefault();
    const next = Number(usageDraft.replace(/,/g, "").trim());
    if (!Number.isFinite(next) || next < 0) return;
    const value = vehicle.unit === "hours" ? Math.round(next * 10) / 10 : Math.round(next);
    setUsageById((current) => ({ ...current, [vehicle.id]: value }));
    setEditingUsage(false);
  }

  const dueCount = useMemo(
    () => vehicle.services.filter((s) => serviceTone(remain(s, usage, done[s.id]), s.interval) === "due").length,
    [vehicle, done, usage],
  );

  return (
    <main className="min-h-screen bg-ink text-bone">
      <header className="mx-auto flex max-w-3xl items-end justify-between gap-3 px-4 pt-4">
        <div>
          <p className="font-display text-2xl leading-none">Axlehouse</p>
          <h1 className="mt-1 text-sm text-mute">{vehicle.name}</h1>
        </div>
        {editingUsage ? (
          <form onSubmit={saveUsage} className="flex items-center gap-2">
            <label className="sr-only" htmlFor="usage">
              Update {vehicle.unit}
            </label>
            <input
              id="usage"
              inputMode="decimal"
              value={usageDraft}
              onChange={(event) => setUsageDraft(event.target.value)}
              className="min-h-11 w-28 rounded-xl border border-line bg-panel px-3 text-right text-sm text-bone outline-none"
            />
            <button type="submit" className="min-h-11 rounded-xl bg-brass px-3 text-sm font-medium text-ink">
              Save
            </button>
            <button type="button" onClick={() => setEditingUsage(false)} className="min-h-11 rounded-xl border border-line px-3 text-sm text-mute">
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setUsageDraft(String(usage));
              setEditingUsage(true);
            }}
            className="min-h-11 text-right"
          >
            <span className="block text-sm text-brass">{formatUsage(usage, vehicle.unit)}</span>
            <span className="block text-xs text-mute">Update {vehicle.unit}</span>
          </button>
        )}
      </header>

      <div className="mx-auto mt-3 flex max-w-3xl gap-2 overflow-x-auto px-4 pb-3">
        {fleet.map((item) => {
          const on = item.id === vehicle.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setVehicleId(item.id);
                setEditingUsage(false);
              }}
              aria-pressed={on}
              className={
                "min-h-11 shrink-0 rounded-full border px-3 text-sm " +
                (on ? "border-brass bg-panel text-bone" : "border-line text-mute")
              }
            >
              {item.short}
            </button>
          );
        })}
      </div>

      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 pb-2">
        <div className="flex rounded-full border border-line p-1" role="group" aria-label="Inside or outside">
          <button
            type="button"
            aria-pressed={shell === "out"}
            onClick={() => setShell("out")}
            className={"min-h-11 rounded-full px-3 text-sm " + (shell === "out" ? "bg-panel text-bone" : "text-mute")}
          >
            Outside
          </button>
          <button
            type="button"
            aria-pressed={shell === "in"}
            onClick={() => setShell("in")}
            className={"min-h-11 rounded-full px-3 text-sm " + (shell === "in" ? "bg-panel text-bone" : "text-mute")}
          >
            Inside
          </button>
        </div>
        {shell === "out" ? (
          <button
            type="button"
            onClick={() => setOutside(OUTSIDE[(OUTSIDE.indexOf(outside) + 1) % OUTSIDE.length] ?? "side")}
            className="min-h-11 rounded-full border border-line px-3 text-sm"
          >
            Rotate
          </button>
        ) : null}
      </div>
      <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 pb-3" role="tablist" aria-label="Vehicle angle">
        {(shell === "out" ? OUTSIDE : INSIDE).map((id) => {
          const on = face === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => (shell === "out" ? setOutside(id) : setInside(id))}
              className={
                "min-h-11 shrink-0 rounded-full border px-3 text-sm " +
                (on ? "border-brass bg-panel text-bone" : "border-line text-mute")
              }
            >
              {FACE_LABEL[id]}
            </button>
          );
        })}
      </div>

      <section className="relative mx-auto max-w-3xl" aria-label="Vehicle in current weather">
        {face === "side" ? (
          <GarageStage vehicle={vehicle} mods={mods} weather={weather} />
        ) : (
          <InspectionPlate vehicle={vehicle} mods={mods} done={done} usage={usage} face={face} />
        )}
        {face === "side" ? (
        <div className="absolute top-3 left-3 z-10 max-w-xs rounded-2xl border border-line bg-ink/80 p-3">
          <div className="flex items-center gap-2 text-sm">
            {weatherIcon(weather)}
            <span className="font-medium">{weather.label}</span>
            {weather.tempF !== null ? <span className="text-ice">{weather.tempF}°</span> : null}
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-mute">
            <MapPin className="size-3" />
            {weather.place}
            {weather.windMph !== null ? ` · ${weather.windMph} mph` : ""}
          </p>
          <p className="mt-1 text-xs text-ice">{note}</p>
        </div>
        ) : null}
      </section>
      <p className="mx-auto max-w-3xl px-4 pt-2 text-sm text-bone">{lookLine(vehicle, mods)}</p>
      <ShareBuild vehicle={live} mods={mods} done={done} />

      <section className="mx-auto max-w-3xl px-4 pt-3">
        <form onSubmit={onSearch} className="flex gap-2">
          <label className="sr-only" htmlFor="place">
            City for live weather
          </label>
          <input
            id="place"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="City for the sky behind it"
            className="min-h-11 flex-1 rounded-xl border border-line bg-panel px-3 text-sm text-bone outline-none"
          />
          <button type="submit" className="min-h-11 rounded-xl bg-brass px-4 text-sm font-medium text-ink">
            {finding ? "…" : "Set sky"}
          </button>
        </form>
        {hits.length > 0 ? (
          <ul className="mt-2 overflow-hidden rounded-xl border border-line">
            {hits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => choosePlace(hit)}
                  className="min-h-11 w-full px-3 text-left text-sm hover:bg-panel"
                >
                  {placeLabel(hit)}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="mx-auto mt-4 flex max-w-3xl gap-2 px-4" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={panel === "desk"}
          onClick={() => setPanel("desk")}
          className={"min-h-11 flex-1 rounded-xl border text-sm " + (panel === "desk" ? "border-brass bg-panel" : "border-line text-mute")}
        >
          CEO
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panel === "lot"}
          onClick={() => setPanel("lot")}
          className={"min-h-11 flex-1 rounded-xl border text-sm " + (panel === "lot" ? "border-brass bg-panel" : "border-line text-mute")}
        >
          Modifications
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={panel === "health"}
          onClick={() => setPanel("health")}
          className={"min-h-11 flex-1 rounded-xl border text-sm " + (panel === "health" ? "border-brass bg-panel" : "border-line text-mute")}
        >
          Health {dueCount > 0 ? `· ${dueCount} due` : ""}
        </button>
      </div>

      {panel === "desk" ? (
        <section className="mx-auto max-w-3xl space-y-5 px-4 py-4" aria-label="CEO desk">
          <p className="text-sm text-mute">The lot is live. Open a project to stand on that vehicle.</p>
          {DESK_GROUPS.map((group) => (
            <div key={group}>
              <p className="mb-2 text-xs tracking-wide text-mute">{group}</p>
              <ul className="space-y-2">
                {DESK_PROJECTS.filter((project) => project.group === group).map((project) => {
                  const rig = project.vehicleId ? fleet.find((item) => item.id === project.vehicleId) : undefined;
                  const rigUsage = rig ? (usageById[rig.id] ?? rig.usage) : 0;
                  const due = rig
                    ? rig.services.filter((service) => serviceTone(remain(service, rigUsage, done[service.id]), service.interval) === "due").length
                    : 0;
                  return (
                    <li key={project.id}>
                      {project.vehicleId ? (
                        <button
                          type="button"
                          onClick={() => openProject(project)}
                          className="w-full rounded-2xl border border-line bg-panel p-4 text-left"
                        >
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="text-sm">{project.title}</span>
                            <span className="shrink-0 text-xs text-brass">{due > 0 ? `${due} due` : "Clear"}</span>
                          </span>
                          <span className="mt-1 block text-xs text-mute">{project.note}</span>
                        </button>
                      ) : (
                        <div className="rounded-2xl border border-line bg-panel p-4">
                          <p className="text-sm">{project.title}</p>
                          <p className="mt-1 text-xs text-mute">{project.note}</p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>
      ) : panel === "lot" ? (
        <section className="mx-auto max-w-3xl space-y-4 px-4 py-4" aria-label="Modifications">
          <ModRow label="Paint">
            {PAINTS.map((paint) => (
              <Chip key={paint.id} pressed={mods.paint === paint.id} onClick={() => patch({ paint: paint.id })}>
                <Swatch hex={paint.hex} />
                {paint.label}
              </Chip>
            ))}
          </ModRow>
          <ModRow label="Glass">
            <Chip pressed={mods.tint === 0} onClick={() => patch({ tint: 0 })}>
              Clear
            </Chip>
            <Chip pressed={mods.tint === 0.45} onClick={() => patch({ tint: 0.45 })}>
              Tint
            </Chip>
            <Chip pressed={mods.tint === 0.75} onClick={() => patch({ tint: 0.75 })}>
              Limo
            </Chip>
          </ModRow>
          <ModRow label="Stance">
            {(["slammed", "stock", "lifted"] as Stance[]).map((stance) => (
              <Chip key={stance} pressed={mods.stance === stance} onClick={() => patch({ stance })}>
                {stance === "slammed" ? "Slammed" : stance === "lifted" ? "Lifted" : "Stock"}
              </Chip>
            ))}
          </ModRow>
          <ModRow label="Wheels">
            {WHEELS.map((wheel) => (
              <Chip key={wheel.id} pressed={mods.wheels === wheel.id} onClick={() => patch({ wheels: wheel.id })}>
                <Swatch hex={wheel.hex} />
                {wheel.label}
              </Chip>
            ))}
          </ModRow>
          {TIRES.some((tire) => tire.vehicles.includes(vehicle.id)) ? (
            <ModRow label="Tires">
              {TIRES.filter((tire) => tire.vehicles.includes(vehicle.id)).map((tire) => (
                <Chip key={tire.id} pressed={mods.tires === tire.id} onClick={() => patch({ tires: tire.id })}>
                  {tire.label}
                </Chip>
              ))}
            </ModRow>
          ) : null}
          {vehicle.id === "tacoma" ? (
            <ModRow label="Grille">
              {GRILLES.map((grille) => (
                <Chip key={grille.id} pressed={mods.grille === grille.id} onClick={() => patch({ grille: grille.id })}>
                  {grille.label}
                </Chip>
              ))}
            </ModRow>
          ) : null}
          <ModRow label="Bolt-ons">
            {partsFor(vehicle.id).length === 0 ? (
              <>
                <Chip pressed={mods.lights} onClick={() => patch({ lights: !mods.lights })}>
                  Light bar
                </Chip>
                <Chip pressed={mods.rack} onClick={() => patch({ rack: !mods.rack })}>
                  {bolts.rack}
                </Chip>
                <Chip pressed={mods.armor} onClick={() => patch({ armor: !mods.armor })}>
                  {bolts.armor}
                </Chip>
              </>
            ) : null}
            <button type="button" onClick={() => setModsById((c) => ({ ...c, [vehicle.id]: startingMods(vehicle.id) }))} className="min-h-11 shrink-0 rounded-full border border-line px-3 text-sm text-mute">
              Reset look
            </button>
          </ModRow>
          {(["Toyota form", "Overland", "Street", "Inside"] as PartSource[]).map((source) => {
            const parts = partsFor(vehicle.id).filter((part) => part.source === source);
            if (!parts.length) return null;
            return (
              <ModRow key={source} label={source}>
                {parts.map((part) => (
                  <Chip
                    key={part.id}
                    pressed={part.isOn(mods, vehicle)}
                    onClick={() => patch(part.isOn(mods, vehicle) ? part.off : partApply(part, vehicle))}
                  >
                    {part.label}
                  </Chip>
                ))}
              </ModRow>
            );
          })}
          {mods.armor && (vehicle.id === "4runner" || vehicle.id === "tacoma") ? (
            <div>
              <p className="mb-2 text-xs tracking-wide text-mute">Slider angle {mods.sliderAngle}°</p>
              <input
                type="range"
                min={-15}
                max={35}
                value={mods.sliderAngle}
                aria-label="Slider angle"
                onChange={(event) => patch({ sliderAngle: Number(event.target.value) })}
                className="h-11 w-full accent-brass"
              />
              <p className="text-xs text-mute">0° is the Toyota step. Trail tuck is {vehicle.trailAngle}° on this truck.</p>
            </div>
          ) : null}
          <p className="text-xs text-mute">
            {vehicle.mpg} · {vehicle.fuel}. Changes hit the vehicle above, in the weather, not a separate preview.
          </p>
        </section>
      ) : (
        <section className="mx-auto max-w-3xl space-y-3 px-4 py-4" aria-label="Maintenance">
          <div className="flex items-center justify-between rounded-2xl border border-line bg-panel p-4">
            <div>
              <p className="text-xs text-mute">Health</p>
              <p className="font-display text-4xl leading-none">{score}</p>
            </div>
            <p className="max-w-40 text-right text-sm text-mute">
              {dueCount === 0 ? "Nothing overdue." : `${dueCount} item${dueCount === 1 ? "" : "s"} due.`}
            </p>
          </div>
          <ul className="space-y-2">
            {vehicle.services.map((service) => {
              const left = remain(service, usage, done[service.id]);
              const tone = serviceTone(left, service.interval);
              const unit = vehicle.unit === "hours" ? "hr" : "mi";
              return (
                <li key={service.id} className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-3">
                  <Wrench className={tone === "due" ? "size-4 text-amber" : "size-4 text-brass"} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{service.name}</p>
                    <p className="text-xs text-mute">
                      {tone === "due" ? "Due now" : tone === "soon" ? "Due soon" : "On schedule"}
                      {" · "}
                      {Math.abs(Math.round(left)).toLocaleString()} {unit} {left >= 0 ? "left" : "over"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="min-h-11 rounded-xl border border-line px-3 text-sm"
                    onClick={() => setDone((current) => ({ ...current, [service.id]: usage }))}
                  >
                    Done
                  </button>
                  {vehicle.rockauto ? (
                    <a
                      className="min-h-11 rounded-xl bg-brass px-3 py-3 text-sm font-medium text-ink"
                      href={vehicle.rockauto}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Parts
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}

function readSaved(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : {};
  } catch {
    return {};
  }
}

function ModRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs tracking-wide text-mute">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">{children}</div>
    </div>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={
        "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm " +
        (pressed ? "border-brass bg-panel text-bone" : "border-line text-mute")
      }
    >
      {children}
    </button>
  );
}

function Swatch({ hex }: { hex: string | null }) {
  return (
    <span
      className="size-3 rounded-full border border-line"
      style={hex ? { background: hex } : { background: "transparent" }}
    />
  );
}
