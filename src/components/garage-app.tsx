import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  Bell,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Home,
  MapPin,
  Menu,
  Moon,
  ShoppingBag,
  Snowflake,
  Sun,
  User,
  Wrench,
} from "lucide-react";
import { GarageStage } from "@/components/garage-stage";
import { InspectionPlate } from "@/components/inspection-plate";
import { MaintenancePanel } from "@/components/maintenance-panel";
import { ShareBuild } from "@/components/share-build";
import { FACE_LABEL, INSIDE, OUTSIDE, type Face } from "@/lib/faces";
import {
  GRILLES,
  PAINTS,
  SLIDER_STYLES,
  TIRES,
  WHEELS,
  boltLabels,
  dueCountFor,
  fleet,
  formatUsage,
  healthScore,
  itemStatus,
  partApply,
  partsFor,
  startingMods,
  type ItemStatus,
  type Mods,
  type PartSource,
  type Stance,
  type Vehicle,
} from "@/lib/fleet";
import { DESK_GROUPS, DESK_PROJECTS, type DeskProject } from "@/lib/desk";
import {
  formatLogDate,
  lastDateByVehicle,
  lastDateMap,
  lastDoneByVehicle,
  lastDoneMap,
  latestLogForService,
  parseLogs,
  todayIso,
  type MaintenanceLog,
} from "@/lib/logs";
import { spinTestEnabled } from "@/lib/spin-sets";
import { ICE_LOT, fetchWeather, placeLabel, searchPlaces, type PlaceHit, type WeatherNow } from "@/lib/weather";

const View360 = lazy(() => import("@/components/view-360").then((mod) => ({ default: mod.View360 })));

const STORE_KEY = "axlehouse-lot";

type Saved = {
  vehicleId: string;
  mods: Record<string, Mods>;
  done: Record<string, number>;
  usage: Record<string, number>;
  logs: MaintenanceLog[];
  place: { name: string; lat: number; lon: number } | null;
};

type Tab = "home" | "maintenance" | "accessories" | "profile";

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
    if (vehicle.id === "tacoma") bits.push("Rhino Liner tube sliders");
    else {
      const angle = mods.sliderAngle ? ` ${mods.sliderAngle}°` : "";
      bits.push(`${bolts.armor.toLowerCase()}${angle}`);
    }
  }
  if (vehicle.id === "tacoma") bits.push("Bilstein 5100, 2 inch lift, Eibach springs");
  if (mods.skid === "front") bits.push("TRD front skid plate");
  if (mods.skid === "full") bits.push("underbody skids");
  if (mods.tires === "baja-boss") bits.push("Mickey Thompson Baja Boss A/T tires");
  if (mods.tires === "wildpeak") bits.push("Falken Wildpeak A/T4W tires");
  if (mods.grille === "trd-pro") bits.push("TRD Pro grille");
  return bits.length ? bits.join(" · ") : "Stock, nothing bolted on";
}

function finishLine(vehicle: Vehicle, mods: Mods): string {
  const paint = PAINTS.find((p) => p.id === mods.paint);
  if (mods.paint !== "stock" && paint) return `${paint.label} paint`;
  if (vehicle.id === "4runner") return "TRD Off-Road Premium";
  if (vehicle.id === "tacoma") return "Gunmetal Gray Metallic";
  if (vehicle.id === "elantra") return "Sports N";
  return vehicle.fuel;
}

function specLine(vehicle: Vehicle): string {
  if (vehicle.id === "4runner") return "4dr SUV · TRD Off-Road · 4WD";
  if (vehicle.id === "tacoma") return "Double cab · TRD Off-Road · 4WD";
  if (vehicle.id === "elantra") return "4dr sedan · Elantra N";
  if (vehicle.id === "mower") return "Riding mower · hour meter";
  return "Scooter · hour meter";
}

function conditionCopy(score: number): { label: string; note: string } {
  if (score >= 85) return { label: "Good Condition", note: "Keep up the maintenance on this rig." };
  if (score >= 70) return { label: "Due soon", note: "A service window is coming up." };
  return { label: "Needs attention", note: "One or more items are due now." };
}

function dueCopy(status: ItemStatus, unit: Vehicle["unit"]): string {
  if (status.complete) return "Complete";
  const amount = Math.abs(Math.round(status.milesLeft)).toLocaleString();
  const suffix = unit === "hours" ? "hr" : "miles";
  const miles = status.milesLeft < 0 ? `${amount} ${suffix} over` : status.milesLeft === 0 ? "Due now" : `${amount} ${suffix} left`;
  if (status.monthsLeft === null) {
    return status.lastDate ? miles : `${miles} · date unknown`;
  }
  const months = Math.abs(status.monthsLeft);
  const monthCopy = `${months} month${months === 1 ? "" : "s"} ${status.monthsLeft >= 0 ? "left" : "over"}`;
  if (status.timeTone === "due" || status.timeTone === "soon") return `${miles} · ${monthCopy}`;
  return miles;
}

function msUntilNextDay(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

function lookPills(vehicle: Vehicle, mods: Mods): string[] {
  const wheel = WHEELS.find((item) => item.id === mods.wheels);
  const pills = [mods.wheels === "stock" || !wheel ? "Stock wheels" : `${wheel.label} wheels`];
  if (mods.tint === 0.45) pills.push("Tint");
  else if (mods.tint === 0.75) pills.push("Limo tint");
  else if (mods.stance !== "stock") pills.push(mods.stance === "lifted" ? "Lifted" : "Slammed");
  else pills.push(vehicle.mpg);
  if (mods.armor) pills.push(boltLabels(vehicle.id).armor);
  return pills;
}

export function GarageApp() {
  const [vehicleId, setVehicleId] = useState(fleet[0]?.id ?? "4runner");
  const [modsById, setModsById] = useState<Record<string, Mods>>({});
  const [done, setDone] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [usageById, setUsageById] = useState<Record<string, number>>({});
  const [logFocusId, setLogFocusId] = useState<string | null>(null);
  const [editingUsage, setEditingUsage] = useState(false);
  const [usageDraft, setUsageDraft] = useState("");
  const [weather, setWeather] = useState<WeatherNow>(ICE_LOT);
  const [note, setNote] = useState("Showing the ice outside.");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [finding, setFinding] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [skyOpen, setSkyOpen] = useState(false);
  const [shell, setShell] = useState<"out" | "in">("out");
  const [outside, setOutside] = useState<Face>("side");
  const [inside, setInside] = useState<Face>("cabin");
  const [ready, setReady] = useState(false);
  const [asOf, setAsOf] = useState(() => new Date());
  const [view360Open, setView360Open] = useState(false);
  const [spinTest, setSpinTest] = useState(false);
  const face = shell === "out" ? outside : inside;

  const vehicle = fleet.find((v) => v.id === vehicleId) ?? fleet[0]!;
  const usage = usageById[vehicle.id] ?? vehicle.usage;
  const live = { ...vehicle, usage };
  const mods = { ...startingMods(vehicle.id), ...(modsById[vehicle.id] ?? {}) };
  const bolts = boltLabels(vehicle.id);
  const lastDone = useMemo(() => lastDoneMap(vehicle, logs, done), [vehicle, logs, done]);
  const lastDates = useMemo(() => lastDateMap(vehicle, logs), [vehicle, logs]);
  const lastDoneAll = useMemo(() => lastDoneByVehicle(logs, done), [logs, done]);
  const lastDatesAll = useMemo(() => lastDateByVehicle(logs), [logs]);
  const score = healthScore(live, lastDone, lastDates, asOf);
  const street = vehicle.scene === "street";
  const accent = street ? "text-neon" : "text-brass";
  const condition = conditionCopy(score);
  const rankedServices = useMemo(
    () =>
      vehicle.services
        .map((service) => {
          const status = itemStatus(service, usage, lastDone[service.id], lastDates[service.id], asOf);
          const latest = latestLogForService(vehicle, logs, service);
          return {
            service,
            status,
            latest,
          };
        })
        .sort((a, b) => {
          const rank = { due: 0, soon: 1, ok: 2 };
          if (rank[a.status.tone] !== rank[b.status.tone]) return rank[a.status.tone] - rank[b.status.tone];
          return a.status.milesLeft - b.status.milesLeft;
        }),
    [vehicle, usage, lastDone, lastDates, logs, asOf],
  );
  const dueCount = dueCountFor(live, lastDone, lastDates, asOf);
  const recommended = partsFor(vehicle.id).filter((part) => !part.isOn(mods, vehicle)).slice(0, 4);
  const clearLogFocus = useCallback(() => setLogFocusId(null), []);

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
        } else if (
          rig.id === "tacoma" &&
          current &&
          current.armor &&
          current.sliderStyle === "step" &&
          (current.wheels == null || current.wheels === "stock")
        ) {
          migrated[rig.id] = {
            ...startingMods("tacoma"),
            paint: current.paint ?? "stock",
            tint: current.tint ?? 0,
          };
        }
      }
      setModsById(migrated);
    }
    if (saved?.done) setDone(saved.done);
    if (saved?.usage) setUsageById(saved.usage);
    if (saved?.logs) setLogs(parseLogs(saved.logs));
    setReady(true);
    setSpinTest(spinTestEnabled(window.location.search));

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
      logs,
      place: previous.place ?? null,
    };
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
  }, [ready, vehicleId, modsById, done, usageById, logs]);

  useEffect(() => {
    const refresh = () => setAsOf(new Date());
    refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refresh);
    const minute = window.setInterval(() => {
      setAsOf((current) => (todayIsoFrom(current) === todayIso() ? current : new Date()));
    }, 30000);
    let midnight = window.setTimeout(function roll() {
      refresh();
      midnight = window.setTimeout(roll, msUntilNextDay());
    }, msUntilNextDay());
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refresh);
      window.clearInterval(minute);
      window.clearTimeout(midnight);
    };
  }, []);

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
        logs,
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
    setTab(project.panel === "health" ? "maintenance" : project.panel === "lot" ? "accessories" : "home");
    setMenuOpen(project.face !== undefined && project.face !== "side");
  }

  function saveUsage(event: FormEvent) {
    event.preventDefault();
    const next = Number(usageDraft.replace(/,/g, "").trim());
    if (!Number.isFinite(next) || next < 0) return;
    const value = vehicle.unit === "hours" ? Math.round(next * 10) / 10 : Math.round(next);
    setUsageById((current) => ({ ...current, [vehicle.id]: value }));
    setEditingUsage(false);
  }

  function chooseVehicle(id: string) {
    setVehicleId(id);
    setEditingUsage(false);
    setLogFocusId(null);
    setShell("out");
    setOutside("side");
  }

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-6xl flex-col bg-ink text-bone">
      <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            aria-label="Open garage menu"
            onClick={() => setMenuOpen(true)}
            className={"mt-1 grid size-11 place-items-center rounded-full border border-white/20 " + accent}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-none tracking-wide text-white sm:text-5xl">{vehicle.name}</h1>
            <p className={"mt-1 font-label text-sm tracking-[0.14em] uppercase " + accent}>{finishLine(vehicle, mods)}</p>
          </div>
        </div>
        <button
          type="button"
          aria-label={dueCount > 0 ? `${dueCount} maintenance items due` : "Maintenance alerts"}
          onClick={() => setTab("maintenance")}
          className="relative mt-1 grid size-11 place-items-center rounded-full border border-white/20 text-white"
        >
          <Bell className="size-5" />
          {dueCount > 0 ? <span className="absolute top-2 right-2 size-2 rounded-full bg-brass" /> : null}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[calc(8.5rem+env(safe-area-inset-bottom))] sm:px-8">
        {tab === "home" ? (
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <section>
              <div className="relative h-56 overflow-hidden rounded-3xl border border-white/15 sm:h-80 lg:h-[28rem]">
                {face === "side" ? (
                  <>
                    <GarageStage vehicle={vehicle} mods={mods} weather={weather} />
                    <button
                      type="button"
                      aria-label={`Open 360 view of the ${vehicle.short}`}
                      onClick={() => setView360Open(true)}
                      className="absolute inset-0 z-10"
                    />
                    <button
                      type="button"
                      onClick={() => setView360Open(true)}
                      className="absolute right-3 bottom-3 z-20 min-h-11 rounded-full border border-white/30 bg-black/60 px-4 font-label text-sm tracking-[0.14em] text-white uppercase"
                    >
                      360
                    </button>
                  </>
                ) : (
                  <>
                    <GarageStage vehicle={vehicle} mods={mods} weather={weather} showVehicle={false} />
                    <div className="absolute inset-0">
                      <InspectionPlate vehicle={vehicle} mods={mods} done={lastDone} usage={usage} face={face} lastDates={lastDates} asOf={asOf} />
                    </div>
                  </>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 text-sm text-white/85">
                <p>{specLine(vehicle)}</p>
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
                      className="min-h-11 w-28 rounded-full border border-white/25 bg-black/40 px-3 text-right text-sm text-bone outline-none"
                    />
                    <button type="submit" className="min-h-11 rounded-full bg-brass px-3 text-sm font-medium text-ink">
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
                    className="min-h-11 text-right"
                  >
                    {formatUsage(usage, vehicle.unit)}
                  </button>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {lookPills(vehicle, mods).map((pill) => (
                  <span key={pill} className="rounded-full border border-white/70 px-3 py-1 font-label text-xs tracking-[0.08em] text-white">
                    {pill}
                  </span>
                ))}
              </div>
              {lookLine(vehicle, mods) !== "Stock, nothing bolted on" ? (
                <p className="mt-2 text-xs text-mute">{lookLine(vehicle, mods)}</p>
              ) : null}
              <ShareBuild vehicle={live} mods={mods} done={lastDone} />
            </section>

            <section className="space-y-4">
              <div className="rounded-3xl border border-white/15 bg-black/35 px-4 py-5 text-center">
                <p className={"font-label text-xs tracking-[0.2em] uppercase " + accent}>Vehicle health score</p>
                <HealthGauge score={score} accent={street ? "#f0a0c8" : "#e0b15a"} />
                <p className={"mt-2 font-label text-sm tracking-[0.16em] uppercase " + accent}>{condition.label}</p>
                <p className="mt-1 text-sm text-mute">{condition.note}</p>
              </div>

              <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-label text-sm tracking-[0.18em] text-white uppercase">Upcoming maintenance</p>
                  <button type="button" onClick={() => setTab("maintenance")} className={"text-sm " + accent}>
                    View all
                  </button>
                </div>
                <ul className="space-y-2">
                  {rankedServices.slice(0, 2).map(({ service, status, latest }) => (
                    <li key={service.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setLogFocusId(service.id);
                          setTab("maintenance");
                        }}
                        className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 text-left"
                      >
                        <Wrench className={"size-4 " + (status.tone === "due" ? "text-amber" : accent)} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-white">{service.name}</span>
                          <span className="block text-xs text-mute">
                            {latest
                              ? `Last logged ${formatLogDate(latest.date)} · ${dueCopy(status, vehicle.unit)}`
                              : dueCopy(status, vehicle.unit)}
                          </span>
                        </span>
                        <span className={"text-sm " + (status.tone === "ok" ? "text-mute" : accent)}>
                          {status.tone === "due" ? "Due now" : status.tone === "soon" ? "Due soon" : "On schedule"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-label text-sm tracking-[0.18em] text-white uppercase">Accessory recommendations</p>
                  <button type="button" onClick={() => setTab("accessories")} className={"text-sm " + accent}>
                    View all
                  </button>
                </div>
                {recommended.length === 0 ? (
                  <p className="text-sm text-mute">No unused catalog parts for this rig. Open Accessories to change paint, wheels, or stance.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {recommended.map((part) => (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => {
                          patch(partApply(part, vehicle));
                          setTab("accessories");
                        }}
                        className="rounded-2xl border border-white/10 bg-white/5 p-3 text-left"
                      >
                        <span className="block text-sm text-white">{part.label}</span>
                        <span className="mt-1 block text-xs text-mute">{part.detail}</span>
                        <span className={"mt-2 block font-label text-xs tracking-[0.12em] uppercase " + accent}>Add to build</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : null}

        {tab === "maintenance" ? (
          <MaintenancePanel
            vehicle={vehicle}
            usage={usage}
            lastDone={lastDone}
            logs={logs}
            lastDates={lastDates}
            score={score}
            dueCount={dueCount}
            accent={accent}
            asOf={asOf}
            focusServiceId={logFocusId}
            onFocusHandled={clearLogFocus}
            onSave={(log) => {
              setLogs((current) => {
                const exists = current.some((item) => item.id === log.id);
                return exists ? current.map((item) => (item.id === log.id ? log : item)) : [...current, log];
              });
              if (log.mileage > usage) {
                setUsageById((current) => ({ ...current, [vehicle.id]: log.mileage }));
              }
            }}
            onDelete={(id) => setLogs((current) => current.filter((item) => item.id !== id))}
          />
        ) : null}

        {tab === "accessories" ? (
          <AccessoriesPanel
            vehicle={vehicle}
            mods={mods}
            weather={weather}
            bolts={bolts}
            accent={accent}
            patch={patch}
            onReset={() => setModsById((current) => ({ ...current, [vehicle.id]: startingMods(vehicle.id) }))}
          />
        ) : null}

        {tab === "profile" ? (
          <ProfilePanel
            vehicle={vehicle}
            usage={usage}
            usageById={usageById}
            lastDoneAll={lastDoneAll}
            lastDatesAll={lastDatesAll}
            asOf={asOf}
            weather={weather}
            note={note}
            query={query}
            hits={hits}
            finding={finding}
            skyOpen={skyOpen}
            accent={accent}
            onChoose={chooseVehicle}
            onOpenProject={openProject}
            onToggleSky={() => setSkyOpen((open) => !open)}
            onQuery={setQuery}
            onSearch={onSearch}
            onChoosePlace={choosePlace}
          />
        ) : null}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-6xl border-t border-white/15 bg-black/85 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md" aria-label="Garage">
        {(
          [
            ["home", "Home", Home],
            ["maintenance", "Maintenance", Wrench],
            ["accessories", "Accessories", ShoppingBag],
            ["profile", "Profile", User],
          ] as const
        ).map(([id, label, Icon]) => {
          const on = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={"flex min-h-12 flex-1 flex-col items-center justify-center gap-1 text-xs " + (on ? accent : "text-mute")}
            >
              <Icon className="size-5" />
              {label}
            </button>
          );
        })}
      </nav>

      {view360Open ? (
        <Suspense fallback={<div className="fixed inset-0 z-40 grid place-items-center bg-ink text-sm text-mute">Opening 360…</div>}>
          <View360 vehicle={vehicle} mods={mods} testMode={spinTest} onClose={() => setView360Open(false)} />
        </Suspense>
      ) : null}

      {menuOpen ? (
        <div className="fixed inset-0 z-30 bg-black/55" onClick={() => setMenuOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-3xl border-t border-white/20 bg-[#120e0c] px-4 pt-4 pb-8 sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[26rem] sm:rounded-none sm:border-l"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className={"font-label text-sm tracking-[0.22em] uppercase " + accent}>Garage</p>
              <button type="button" onClick={() => setMenuOpen(false)} className="min-h-10 rounded-full border border-white/30 px-3 text-xs text-white">
                Close
              </button>
            </div>
            <p className="mb-2 font-label text-xs tracking-[0.18em] text-brass uppercase">Vehicles</p>
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              {fleet.map((item) => (
                <Chip key={item.id} pressed={item.id === vehicle.id} onClick={() => chooseVehicle(item.id)}>
                  {item.short}
                </Chip>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              <Chip pressed={shell === "out"} onClick={() => setShell("out")}>
                Outside
              </Chip>
              <Chip pressed={shell === "in"} onClick={() => setShell("in")}>
                Inside
              </Chip>
              {shell === "out" ? (
                <Chip pressed={false} onClick={() => setOutside(OUTSIDE[(OUTSIDE.indexOf(outside) + 1) % OUTSIDE.length] ?? "side")}>
                  Rotate
                </Chip>
              ) : null}
            </div>
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Vehicle angle">
              {(shell === "out" ? OUTSIDE : INSIDE).map((id) => (
                <Chip key={id} pressed={face === id} onClick={() => (shell === "out" ? setOutside(id) : setInside(id))}>
                  {FACE_LABEL[id]}
                </Chip>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setTab("home");
              }}
              className="min-h-11 w-full rounded-full border border-white/30 text-sm text-white"
            >
              Show this view on Home
            </button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function HealthGauge({ score, accent }: { score: number; accent: string }) {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  return (
    <div className="relative mx-auto size-36 sm:size-44">
      <svg viewBox="0 0 140 140" className="size-full -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div>
          <p className="font-display text-6xl leading-none text-white">{score}</p>
          <p className="text-sm text-mute">/100</p>
        </div>
      </div>
    </div>
  );
}

function AccessoriesPanel({
  vehicle,
  mods,
  weather,
  bolts,
  accent,
  patch,
  onReset,
}: {
  vehicle: Vehicle;
  mods: Mods;
  weather: WeatherNow;
  bolts: { rack: string; armor: string };
  accent: string;
  patch: (partial: Partial<Mods>) => void;
  onReset: () => void;
}) {
  const truck = vehicle.id === "4runner" || vehicle.id === "tacoma";
  return (
    <section className="space-y-4" aria-label="Modifications">
      <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Accessories</p>
      <div className="relative h-40 overflow-hidden rounded-3xl border border-white/15 sm:h-52">
        <GarageStage vehicle={vehicle} mods={mods} weather={weather} />
      </div>
      <p className="text-xs text-mute">{lookLine(vehicle, mods)}</p>
      {truck ? (
        <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="font-label text-xs tracking-[0.16em] text-brass uppercase">{bolts.armor}</p>
            <Chip
              pressed={mods.armor}
              onClick={() =>
                patch(
                  mods.armor
                    ? { armor: false, sliderAngle: 0 }
                    : { armor: true, sliderStyle: mods.sliderStyle, sliderAngle: mods.sliderAngle },
                )
              }
            >
              {mods.armor ? "On" : "Off"}
            </Chip>
          </div>
          {mods.armor ? (
            <>
              <ModRow label="Slider style">
                {SLIDER_STYLES.map((style) => (
                  <Chip
                    key={style.id}
                    pressed={mods.sliderStyle === style.id}
                    onClick={() => patch({ armor: true, sliderStyle: style.id })}
                  >
                    {style.label}
                  </Chip>
                ))}
              </ModRow>
              <p className="mt-3 mb-2 font-label text-xs tracking-[0.16em] text-brass uppercase">Slider angle {mods.sliderAngle}°</p>
              <input
                type="range"
                min={-15}
                max={35}
                value={mods.sliderAngle}
                aria-label="Slider angle"
                onChange={(event) => patch({ sliderAngle: Number(event.target.value) })}
                className="h-11 w-full accent-brass"
              />
              <p className="text-xs text-mute">
                {vehicle.id === "tacoma"
                  ? "0° is the Rhino Liner tube slider, straight along the rocker."
                  : `0° is the Toyota step. Trail tuck is ${vehicle.trailAngle}° on this truck.`}
              </p>
            </>
          ) : (
            <p className="text-sm text-mute">Turn rock sliders on to set the style and angle. The preview above updates with the truck.</p>
          )}
        </div>
      ) : null}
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
        ) : truck ? (
          <Chip
            pressed={mods.armor}
            onClick={() => patch(mods.armor ? { armor: false, sliderAngle: 0 } : { armor: true, sliderStyle: "tube", sliderAngle: 0 })}
          >
            {bolts.armor}
          </Chip>
        ) : null}
        <button type="button" onClick={onReset} className="min-h-11 shrink-0 rounded-full border border-white/30 px-3 text-sm text-mute">
          Reset look
        </button>
      </ModRow>
      {(["Toyota form", "Overland", "Street", "Inside"] as PartSource[]).map((source) => {
        const parts = partsFor(vehicle.id).filter((part) => part.source === source);
        if (!parts.length) return null;
        return (
          <ModRow key={source} label={source}>
            {parts.map((part) => (
              <Chip key={part.id} pressed={part.isOn(mods, vehicle)} onClick={() => patch(part.isOn(mods, vehicle) ? part.off : partApply(part, vehicle))}>
                {part.label}
              </Chip>
            ))}
          </ModRow>
        );
      })}
      <p className="text-xs text-mute">
        {vehicle.mpg} · {vehicle.fuel}. Changes show on the preview and on Home.
      </p>
    </section>
  );
}

function ProfilePanel({
  vehicle,
  usage,
  usageById,
  lastDoneAll,
  lastDatesAll,
  asOf,
  weather,
  note,
  query,
  hits,
  finding,
  skyOpen,
  accent,
  onChoose,
  onOpenProject,
  onToggleSky,
  onQuery,
  onSearch,
  onChoosePlace,
}: {
  vehicle: Vehicle;
  usage: number;
  usageById: Record<string, number>;
  lastDoneAll: Record<string, Record<string, number>>;
  lastDatesAll: Record<string, Record<string, string>>;
  asOf: Date;
  weather: WeatherNow;
  note: string;
  query: string;
  hits: PlaceHit[];
  finding: boolean;
  skyOpen: boolean;
  accent: string;
  onChoose: (id: string) => void;
  onOpenProject: (project: DeskProject) => void;
  onToggleSky: () => void;
  onQuery: (value: string) => void;
  onSearch: (event: FormEvent) => void;
  onChoosePlace: (hit: PlaceHit) => void;
}) {
  return (
    <section className="space-y-5" aria-label="Profile">
      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Axlehouse lot</p>
        <p className="mt-2 text-sm text-mute">Saved on this device. Open a project to stand on that vehicle.</p>
        <p className="mt-3 text-sm text-white">
          {vehicle.name} · {formatUsage(usage, vehicle.unit)}
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {fleet.map((item) => (
          <Chip key={item.id} pressed={item.id === vehicle.id} onClick={() => onChoose(item.id)}>
            {item.short}
          </Chip>
        ))}
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <button type="button" onClick={onToggleSky} className="flex min-h-11 items-center gap-2 text-sm text-white">
          {weatherIcon(weather)}
          <span>{weather.live ? weather.label : "Sky"}</span>
          {weather.tempF !== null ? <span className="text-ice">{weather.tempF}°</span> : null}
        </button>
        <p className="mt-1 flex items-center gap-1 text-xs text-mute">
          <MapPin className="size-3" />
          {weather.place}
          {weather.windMph !== null ? ` · ${weather.windMph} mph` : ""}
        </p>
        <p className="mt-1 text-xs text-ice">{note}</p>
        {skyOpen ? (
          <form onSubmit={onSearch} className="mt-3 flex gap-2">
            <label className="sr-only" htmlFor="place">
              City for live weather
            </label>
            <input
              id="place"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="City for the sky behind it"
              className="min-h-11 flex-1 rounded-full border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            />
            <button type="submit" className="min-h-11 rounded-full bg-brass px-4 text-sm font-medium text-ink">
              {finding ? "…" : "Set sky"}
            </button>
          </form>
        ) : null}
        {hits.length > 0 ? (
          <ul className="mt-2 overflow-hidden rounded-xl border border-white/20">
            {hits.map((hit) => (
              <li key={hit.id}>
                <button type="button" onClick={() => onChoosePlace(hit)} className="min-h-11 w-full px-3 text-left text-sm hover:bg-white/10">
                  {placeLabel(hit)}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {DESK_GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-2 font-label text-xs tracking-[0.18em] text-brass uppercase">{group}</p>
          <ul className="space-y-2">
            {DESK_PROJECTS.filter((project) => project.group === group).map((project) => {
              const rig = project.vehicleId ? fleet.find((item) => item.id === project.vehicleId) : undefined;
              const rigUsage = rig ? (usageById[rig.id] ?? rig.usage) : 0;
              const due = rig
                ? dueCountFor({ ...rig, usage: rigUsage }, lastDoneAll[rig.id] ?? {}, lastDatesAll[rig.id] ?? {}, asOf)
                : 0;
              return (
                <li key={project.id}>
                  {project.vehicleId ? (
                    <button type="button" onClick={() => onOpenProject(project)} className="w-full rounded-2xl border border-white/15 bg-white/5 p-4 text-left">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-sm">{project.title}</span>
                        <span className="shrink-0 text-xs text-brass">{due > 0 ? `${due} due` : "Clear"}</span>
                      </span>
                      <span className="mt-1 block text-xs text-mute">{project.note}</span>
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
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
  );
}

function todayIsoFrom(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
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
      <p className="mb-2 font-label text-xs tracking-[0.18em] text-brass uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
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
        "inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm " +
        (pressed ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
      }
    >
      {children}
    </button>
  );
}

function Swatch({ hex }: { hex: string | null }) {
  return (
    <span
      className="size-3 rounded-full border border-white/30"
      style={hex ? { background: hex } : { background: "transparent" }}
    />
  );
}
