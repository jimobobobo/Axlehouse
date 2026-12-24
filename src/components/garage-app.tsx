import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Home,
  MapPin,
  Moon,
  ShoppingBag,
  Snowflake,
  Sun,
  User,
  Wrench,
} from "lucide-react";
import { GarageStage } from "@/components/garage-stage";
import { InspectionPlate } from "@/components/inspection-plate";
import { FACE_LABEL, INSIDE, OUTSIDE, type Face } from "@/lib/faces";
import {
  DEFAULT_MODS,
  PAINTS,
  WHEELS,
  boltLabels,
  fleet,
  formatUsage,
  healthScore,
  lookLine,
  partApply,
  partsFor,
  remain,
  serviceTone,
  type Mods,
  type Part,
  type PartSource,
  type Stance,
} from "@/lib/fleet";
import { DESK_GROUPS, DESK_PROJECTS, type DeskProject } from "@/lib/desk";
import { SHOWCASE_LOT, fetchWeather, placeLabel, searchPlaces, type PlaceHit, type WeatherNow } from "@/lib/weather";

const STORE_KEY = "axlehouse-lot";

type Saved = {
  vehicleId: string;
  mods: Record<string, Mods>;
  done: Record<string, number>;
  usage: Record<string, number>;
  place: { name: string; lat: number; lon: number } | null;
};

type TabId = "home" | "maintenance" | "accessories" | "profile";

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

function paintName(mods: Mods): string {
  if (mods.paint === "stock") return "Stock paint";
  return `${PAINTS.find((paint) => paint.id === mods.paint)?.label ?? "Custom"} paint`;
}

export function GarageApp() {
  const [vehicleId, setVehicleId] = useState(fleet[0]?.id ?? "4runner");
  const [modsById, setModsById] = useState<Record<string, Mods>>({});
  const [done, setDone] = useState<Record<string, number>>({});
  const [usageById, setUsageById] = useState<Record<string, number>>({});
  const [editingUsage, setEditingUsage] = useState(false);
  const [usageDraft, setUsageDraft] = useState("");
  const [weather, setWeather] = useState<WeatherNow>(SHOWCASE_LOT);
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [finding, setFinding] = useState(false);
  const [tab, setTab] = useState<TabId>("home");
  const [inspectOpen, setInspectOpen] = useState(false);
  const [shell, setShell] = useState<"out" | "in">("out");
  const [outside, setOutside] = useState<Face>("side");
  const [inside, setInside] = useState<Face>("cabin");
  const [ready, setReady] = useState(false);
  const face = shell === "out" ? outside : inside;

  const vehicle = fleet.find((v) => v.id === vehicleId) ?? fleet[0]!;
  const usage = usageById[vehicle.id] ?? vehicle.usage;
  const live = { ...vehicle, usage };
  const mods = { ...DEFAULT_MODS, ...(modsById[vehicle.id] ?? {}) };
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
    if (saved?.mods) setModsById(saved.mods);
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
          setNote("Weather service missed. Showcase lighting stays up.");
        });
    };

    if (saved?.place) {
      apply(saved.place.lat, saved.place.lon, saved.place.name);
    }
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
      [vehicle.id]: { ...DEFAULT_MODS, ...(current[vehicle.id] ?? {}), ...partial },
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
      .catch(() => setNote("That place did not return weather. Showcase lighting stays up."));
  }

  function openProject(project: DeskProject) {
    if (!project.vehicleId) return;
    setVehicleId(project.vehicleId);
    setEditingUsage(false);
    if (project.face) {
      setInspectOpen(true);
      if (INSIDE.includes(project.face)) {
        setShell("in");
        setInside(project.face);
      } else {
        setShell("out");
        setOutside(project.face);
      }
    }
    setTab(project.panel === "health" ? "maintenance" : "accessories");
    window.scrollTo(0, 0);
  }

  function saveUsage(event: FormEvent) {
    event.preventDefault();
    const next = Number(usageDraft.replace(/,/g, "").trim());
    if (!Number.isFinite(next) || next < 0) return;
    const value = vehicle.unit === "hours" ? Math.round(next * 10) / 10 : Math.round(next);
    setUsageById((current) => ({ ...current, [vehicle.id]: value }));
    setEditingUsage(false);
  }

  const rankedServices = useMemo(() => {
    return [...vehicle.services].sort((a, b) => remain(a, usage, done[a.id]) - remain(b, usage, done[b.id]));
  }, [vehicle, done, usage]);

  const dueCount = useMemo(
    () => vehicle.services.filter((s) => serviceTone(remain(s, usage, done[s.id]), s.interval) === "due").length,
    [vehicle, done, usage],
  );
  const soonCount = useMemo(
    () => vehicle.services.filter((s) => serviceTone(remain(s, usage, done[s.id]), s.interval) === "soon").length,
    [vehicle, done, usage],
  );

  const recommended = partsFor(vehicle.id)
    .filter((part) => !part.isOn(mods, vehicle))
    .slice(0, 4);
  const shopBolts = partsFor(vehicle.id).length === 0;
  const look = lookLine(vehicle, mods);

  const tabs: { id: TabId; label: string; icon: ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="size-4" /> },
    { id: "maintenance", label: "Maintenance", icon: <Wrench className="size-4" /> },
    { id: "accessories", label: "Accessories", icon: <ShoppingBag className="size-4" /> },
    { id: "profile", label: "Profile", icon: <User className="size-4" /> },
  ];

  return (
    <main className="lot-shell min-h-[100svh] pb-28 text-bone">
      <div className="home-column px-4 pt-4 sm:px-5 sm:pt-6">
        <header className="mb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-condensed text-[11px] tracking-[0.42em] text-gold uppercase">Axlehouse</p>
              <h1 className="mt-1 font-display text-[2.35rem] leading-[0.9] tracking-wide uppercase sm:text-5xl">{vehicle.name}</h1>
              <p className="mt-2 font-condensed text-sm tracking-[0.18em] text-mute uppercase">{paintName(mods)}</p>
              {look !== "Stock" && look !== paintName(mods) ? (
                <p className="mt-1 font-condensed text-xs tracking-[0.12em] text-gold uppercase">{look}</p>
              ) : null}
            </div>
            {weather.live ? (
              <div className="shrink-0 pt-1 text-right">
                <div className="flex items-center justify-end gap-2 text-sm">
                  {weatherIcon(weather)}
                  <span>{weather.label}</span>
                </div>
                <p className="mt-1 flex items-center justify-end gap-1 text-xs text-mute">
                  <MapPin className="size-3" />
                  {weather.place}
                </p>
              </div>
            ) : null}
          </div>
        </header>

        <div className="hud-scroll mb-3 flex gap-1.5" role="group" aria-label="Vehicles">
          {fleet.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === vehicle.id}
              onClick={() => {
                setVehicleId(item.id);
                setEditingUsage(false);
                window.scrollTo(0, 0);
              }}
              className="pill"
            >
              {item.short}
            </button>
          ))}
        </div>
      </div>

      <section className="hero-card mx-auto h-56 w-full max-w-[32rem] sm:h-72" aria-label="Vehicle showcase">
        <GarageStage vehicle={vehicle} mods={mods} weather={weather} hero />
        {face === "side" ? null : (
          <InspectionPlate vehicle={vehicle} mods={mods} done={done} usage={usage} face={face} hero />
        )}
        <div className="hero-vignette" />
        <button
          type="button"
          aria-expanded={inspectOpen}
          onClick={() => setInspectOpen((open) => !open)}
          className="pill absolute bottom-3 left-3 z-10 bg-ink/70"
        >
          {inspectOpen ? "Hide inspect" : "Inspect"}
        </button>
      </section>

      <div className="home-column px-4 sm:px-5">
        <div className="mt-3 flex items-end justify-between gap-3 border-b border-line pb-3">
          <p className="max-w-[14rem] font-condensed text-sm leading-snug tracking-[0.12em] text-mute uppercase">
            {vehicle.year} {vehicle.make} · {vehicle.mpg} · {vehicle.fuel}
          </p>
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
                className="min-h-11 w-28 border border-line bg-ink px-3 text-right text-sm text-bone outline-none"
              />
              <button type="submit" className="min-h-11 bg-gold px-3 font-condensed text-sm tracking-[0.12em] text-ink uppercase">
                Save
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setUsageDraft(String(usage));
                setEditingUsage(true);
              }}
              className="min-h-11 shrink-0 text-right"
            >
              <span className="block whitespace-nowrap font-display text-[1.85rem] leading-none text-gold">{formatUsage(usage, vehicle.unit)}</span>
              <span className="mt-1 block font-condensed text-[11px] tracking-[0.16em] text-mute uppercase">Update {vehicle.unit}</span>
            </button>
          )}
        </div>

        {face !== "side" ? (
          <p className="mt-3 font-condensed text-xs tracking-[0.16em] text-gold uppercase">{FACE_LABEL[face]}</p>
        ) : null}

        {inspectOpen ? (
          <div className="hud-scroll mt-2 flex gap-2" role="group" aria-label="Inside or outside">
            <button type="button" aria-pressed={shell === "out"} onClick={() => setShell("out")} className="pill">
              Outside
            </button>
            <button type="button" aria-pressed={shell === "in"} onClick={() => setShell("in")} className="pill">
              Inside
            </button>
            {shell === "out" ? (
              <button
                type="button"
                onClick={() => setOutside(OUTSIDE[(OUTSIDE.indexOf(outside) + 1) % OUTSIDE.length] ?? "side")}
                className="pill"
              >
                Rotate
              </button>
            ) : null}
            {(shell === "out" ? OUTSIDE : INSIDE).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={face === id}
                onClick={() => (shell === "out" ? setOutside(id) : setInside(id))}
                className="pill"
              >
                {FACE_LABEL[id]}
              </button>
            ))}
          </div>
        ) : null}

        {tab === "home" ? (
          <div className="mt-4 space-y-4">
            <HealthRing score={score} dueCount={dueCount} soonCount={soonCount} vehicleName={vehicle.short} />

            <section className="home-card p-4" aria-label="Upcoming maintenance">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-condensed text-sm tracking-[0.22em] text-gold uppercase">Upcoming maintenance</p>
                <button type="button" onClick={() => setTab("maintenance")} className="font-condensed text-sm tracking-[0.14em] text-gold uppercase">
                  View all
                </button>
              </div>
              <ul className="space-y-2">
                {rankedServices.slice(0, 2).map((service) => (
                  <li key={service.id}>
                    <ServiceRow
                      name={service.name}
                      left={remain(service, usage, done[service.id])}
                      interval={service.interval}
                      unit={vehicle.unit}
                      rockauto={vehicle.rockauto}
                      onDone={() => setDone((current) => ({ ...current, [service.id]: usage }))}
                    />
                  </li>
                ))}
              </ul>
            </section>

            <section aria-label="Accessory recommendations">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="font-condensed text-sm tracking-[0.22em] text-gold uppercase">Accessory recommendations</p>
                <button type="button" onClick={() => setTab("accessories")} className="font-condensed text-sm tracking-[0.14em] text-gold uppercase">
                  View all
                </button>
              </div>
              {shopBolts ? (
                <div className="grid grid-cols-2 gap-3">
                  <ShopCard label="Light bar" detail="Bolt-on lighting for this rig." on={mods.lights} onToggle={() => patch({ lights: !mods.lights })} />
                  <ShopCard label={bolts.rack} detail="Bolt-on rack for this rig." on={mods.rack} onToggle={() => patch({ rack: !mods.rack })} />
                  <ShopCard label={bolts.armor} detail="Bolt-on protection for this rig." on={mods.armor} onToggle={() => patch({ armor: !mods.armor })} />
                </div>
              ) : recommended.length === 0 ? (
                <p className="home-card p-4 text-sm text-mute">Every listed accessory for this rig is already on.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {recommended.map((part) => (
                    <PartCard
                      key={part.id}
                      part={part}
                      on={false}
                      onToggle={() => patch(partApply(part, vehicle))}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        {tab === "maintenance" ? (
          <section className="mt-6 space-y-4" aria-label="Maintenance">
            <HealthRing score={score} dueCount={dueCount} soonCount={soonCount} vehicleName={vehicle.short} />
            <ul className="home-card divide-y divide-line px-4">
              {vehicle.services.map((service) => (
                <li key={service.id} className="py-3">
                  <ServiceRow
                    name={service.name}
                    left={remain(service, usage, done[service.id])}
                    interval={service.interval}
                    unit={vehicle.unit}
                    rockauto={vehicle.rockauto}
                    onDone={() => setDone((current) => ({ ...current, [service.id]: usage }))}
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {tab === "accessories" ? (
          <section className="mt-6 space-y-4" aria-label="Modifications">
            <p className="font-display text-4xl tracking-wide uppercase">Accessories</p>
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
              <button
                type="button"
                onClick={() => setModsById((c) => ({ ...c, [vehicle.id]: DEFAULT_MODS }))}
                className="pill"
              >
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
              <div className="home-card p-4">
                <p className="mb-2 font-condensed text-xs tracking-[0.18em] text-mute uppercase">Slider angle {mods.sliderAngle}°</p>
                <input
                  type="range"
                  min={-15}
                  max={35}
                  value={mods.sliderAngle}
                  aria-label="Slider angle"
                  onChange={(event) => patch({ sliderAngle: Number(event.target.value) })}
                  className="h-11 w-full accent-gold"
                />
                <p className="text-xs text-mute">0° is the Toyota step. Trail tuck is {vehicle.trailAngle}° on this truck.</p>
              </div>
            ) : null}
            <p className="text-xs text-mute">
              {vehicle.mpg} · {vehicle.fuel}. Changes hit the vehicle on the hero, not a separate preview.
            </p>
          </section>
        ) : null}

        {tab === "profile" ? (
          <section className="mt-6 space-y-5" aria-label="CEO desk">
            <div>
              <p className="font-condensed text-[11px] tracking-[0.32em] text-gold uppercase">Profile</p>
              <h2 className="font-display text-4xl tracking-wide uppercase">CEO desk</h2>
              <p className="mt-1 font-condensed text-sm tracking-[0.12em] text-mute uppercase">Open a project to stand on that vehicle.</p>
            </div>

            <form onSubmit={onSearch} className="flex gap-2">
              <label className="sr-only" htmlFor="place">
                City for live weather
              </label>
              <input
                id="place"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="City for the sky behind it"
                className="min-h-11 flex-1 border border-line bg-panel px-3 font-condensed text-sm tracking-[0.08em] text-bone outline-none"
              />
              <button type="submit" className="min-h-11 bg-gold px-4 font-condensed text-sm font-semibold tracking-[0.14em] text-ink uppercase">
                {finding ? "…" : "Set sky"}
              </button>
            </form>
            {hits.length > 0 ? (
              <ul className="overflow-hidden border border-line">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <button type="button" onClick={() => choosePlace(hit)} className="min-h-11 w-full px-3 text-left text-sm hover:bg-panel">
                      {placeLabel(hit)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {note ? <p className="text-xs text-ice">{note}</p> : null}

            {DESK_GROUPS.map((group) => (
              <div key={group}>
                <p className="mb-1 font-condensed text-xs tracking-[0.24em] text-gold uppercase">{group}</p>
                <ul>
                  {DESK_PROJECTS.filter((project) => project.group === group).map((project, index) => {
                    const rig = project.vehicleId ? fleet.find((item) => item.id === project.vehicleId) : undefined;
                    const rigUsage = rig ? (usageById[rig.id] ?? rig.usage) : 0;
                    const due = rig
                      ? rig.services.filter((service) => serviceTone(remain(service, rigUsage, done[service.id]), service.interval) === "due")
                          .length
                      : 0;
                    const body = (
                      <>
                        <span className="font-display text-2xl text-gold/80">{String(index + 1).padStart(2, "0")}</span>
                        <span>
                          <span className="block font-condensed text-lg tracking-[0.08em] uppercase">{project.title}</span>
                          <span className="mt-1 block text-xs text-mute">{project.note}</span>
                        </span>
                        <span className="shrink-0 font-condensed text-xs tracking-[0.16em] text-gold uppercase">
                          {project.vehicleId ? (due > 0 ? `${due} due` : "Clear") : "Open"}
                        </span>
                      </>
                    );
                    return (
                      <li key={project.id}>
                        {project.vehicleId ? (
                          <button type="button" onClick={() => openProject(project)} className="desk-row">
                            {body}
                          </button>
                        ) : (
                          <div className="desk-row">{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ) : null}
      </div>

      <nav className="tab-bar fixed inset-x-0 bottom-0 z-30" aria-label="Garage tabs">
        <div className="home-column grid grid-cols-4" role="tablist">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}

function HealthRing({
  score,
  dueCount,
  soonCount,
  vehicleName,
}: {
  score: number;
  dueCount: number;
  soonCount: number;
  vehicleName: string;
}) {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - score / 100);
  const tone = dueCount > 0 ? "#ff7a2f" : soonCount > 0 ? "#f0b429" : "#f0b429";
  const status = dueCount > 0 ? "Service due" : soonCount > 0 ? "Due soon" : "On schedule";
  const detail =
    dueCount > 0
      ? `${dueCount} item${dueCount === 1 ? "" : "s"} due on the ${vehicleName}.`
      : soonCount > 0
        ? `${soonCount} item${soonCount === 1 ? "" : "s"} coming due on the ${vehicleName}.`
        : `${vehicleName} is on schedule.`;

  return (
    <section className="health-ring flex flex-col items-center px-2 py-2" aria-label="Vehicle health score">
      <p className="font-condensed text-xs tracking-[0.28em] text-gold uppercase">Vehicle health score</p>
      <div className="relative mt-2 size-36">
        <svg viewBox="0 0 140 140" className="size-36" aria-hidden="true">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#2a3140" strokeWidth="8" />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={tone}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform="rotate(-90 70 70)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-5xl leading-none text-bone sm:text-6xl">{score}</p>
          <p className="font-condensed text-sm tracking-[0.16em] text-mute">/100</p>
        </div>
      </div>
      <p className="mt-3 font-condensed text-lg tracking-[0.12em] text-gold uppercase">{status}</p>
      <p className="mt-1 max-w-xs text-center text-sm text-mute">{detail}</p>
    </section>
  );
}

function ServiceRow({
  name,
  left,
  interval,
  unit,
  rockauto,
  onDone,
}: {
  name: string;
  left: number;
  interval: number;
  unit: "miles" | "hours";
  rockauto: string | null;
  onDone: () => void;
}) {
  const tone = serviceTone(left, interval);
  const unitLabel = unit === "hours" ? "hr" : "mi";
  return (
    <div className="flex items-center gap-3 border border-line bg-ink/40 px-3 py-2.5">
      <Wrench className={tone === "due" ? "size-4 text-amber" : "size-4 text-gold"} />
      <div className="min-w-0 flex-1">
        <p className="font-condensed text-base tracking-[0.08em] uppercase">{name}</p>
        <p className="text-xs text-mute">
          {tone === "due" ? "Due now" : tone === "soon" ? "Due soon" : "On schedule"} · {Math.abs(Math.round(left)).toLocaleString()} {unitLabel} {left >= 0 ? "left" : "over"}
        </p>
      </div>
      <p className={"hidden font-condensed text-sm tracking-[0.1em] uppercase sm:block " + (tone === "due" ? "text-amber" : "text-gold")}>
        {tone === "due" ? "Due now" : `${Math.abs(Math.round(left)).toLocaleString()} ${unitLabel}`}
      </p>
      <button type="button" className="pill" onClick={onDone}>
        Done
      </button>
      {rockauto ? (
        <a className="pill border-gold text-gold" href={rockauto} target="_blank" rel="noreferrer">
          Parts
        </a>
      ) : null}
    </div>
  );
}

function ShopCard({
  label,
  detail,
  on,
  onToggle,
}: {
  label: string;
  detail: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button type="button" onClick={onToggle} className="home-card min-h-28 p-3 text-left">
      <p className="font-condensed text-lg leading-tight tracking-[0.08em] uppercase">{label}</p>
      <p className="mt-1 text-xs leading-snug text-mute">{detail}</p>
      <p className="mt-3 font-condensed text-xs tracking-[0.16em] text-gold uppercase">{on ? "On the rig" : "Add to rig"}</p>
    </button>
  );
}

function PartCard({ part, on, onToggle }: { part: Part; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} className="home-card min-h-28 p-3 text-left">
      <p className="font-condensed text-lg leading-tight tracking-[0.08em] uppercase">{part.label}</p>
      <p className="mt-1 text-xs leading-snug text-mute">{part.detail}</p>
      <p className="mt-3 font-condensed text-xs tracking-[0.16em] text-gold uppercase">{on ? "On the rig" : "Add to rig"}</p>
    </button>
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
      <p className="mb-2 font-condensed text-xs tracking-[0.22em] text-gold uppercase">{label}</p>
      <div className="flex flex-wrap gap-2 pb-1">{children}</div>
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
    <button type="button" aria-pressed={pressed} onClick={onClick} className="pill">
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
