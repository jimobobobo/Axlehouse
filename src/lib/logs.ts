import { fleet, type Service, type Unit, type Vehicle } from "@/lib/fleet";

export type MaintenanceLog = {
  id: string;
  vehicleId: string;
  serviceId: string | null;
  service: string;
  date: string;
  mileage: number;
  notes: string;
  cost: number | null;
};

export type LogDraft = {
  serviceId: string;
  service: string;
  date: string;
  mileage: string;
  notes: string;
  cost: string;
};

const OTHER = "other";

export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function emptyDraft(usage: number): LogDraft {
  return {
    serviceId: OTHER,
    service: "",
    date: todayIso(),
    mileage: String(usage),
    notes: "",
    cost: "",
  };
}

export function draftFromLog(log: MaintenanceLog): LogDraft {
  return {
    serviceId: log.serviceId ?? OTHER,
    service: log.service,
    date: log.date,
    mileage: String(log.mileage),
    notes: log.notes,
    cost: log.cost === null ? "" : String(log.cost),
  };
}

export function isOtherService(serviceId: string): boolean {
  return serviceId === OTHER || serviceId === "";
}

export function otherServiceId(): string {
  return OTHER;
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function matchService(vehicle: Vehicle, serviceId: string | null, serviceName: string): Service | undefined {
  if (serviceId) {
    const byId = vehicle.services.find((item) => item.id === serviceId);
    if (byId) return byId;
  }
  const name = normalizeName(serviceName);
  if (!name) return undefined;
  return vehicle.services.find((item) => normalizeName(item.name) === name);
}

export function parseLogs(raw: unknown): MaintenanceLog[] {
  if (!Array.isArray(raw)) return [];
  const logs: MaintenanceLog[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<MaintenanceLog>;
    if (typeof row.id !== "string" || typeof row.vehicleId !== "string") continue;
    if (!fleet.some((vehicle) => vehicle.id === row.vehicleId)) continue;
    if (typeof row.service !== "string" || !row.service.trim()) continue;
    if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) continue;
    if (typeof row.mileage !== "number" || !Number.isFinite(row.mileage) || row.mileage < 0) continue;
    const cost = row.cost === null || row.cost === undefined ? null : Number(row.cost);
    logs.push({
      id: row.id,
      vehicleId: row.vehicleId,
      serviceId: typeof row.serviceId === "string" ? row.serviceId : null,
      service: row.service.trim(),
      date: row.date,
      mileage: row.mileage,
      notes: typeof row.notes === "string" ? row.notes : "",
      cost: cost !== null && Number.isFinite(cost) && cost >= 0 ? cost : null,
    });
  }
  return logs;
}

export function logsForVehicle(logs: MaintenanceLog[], vehicleId: string): MaintenanceLog[] {
  return logs
    .filter((log) => log.vehicleId === vehicleId)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.mileage !== b.mileage) return b.mileage - a.mileage;
      return a.id < b.id ? 1 : -1;
    });
}

export function latestLogForService(vehicle: Vehicle, logs: MaintenanceLog[], service: Service): MaintenanceLog | undefined {
  const matches = logs.filter((log) => {
    if (log.vehicleId !== vehicle.id) return false;
    const matched = matchService(vehicle, log.serviceId, log.service);
    return matched?.id === service.id;
  });
  if (matches.length === 0) return undefined;
  return matches.reduce((best, log) => {
    if (log.mileage !== best.mileage) return log.mileage > best.mileage ? log : best;
    return log.date >= best.date ? log : best;
  });
}

export function lastDoneMap(vehicle: Vehicle, logs: MaintenanceLog[], done: Record<string, number>): Record<string, number> {
  const next: Record<string, number> = {};
  for (const service of vehicle.services) {
    let last = service.lastDone;
    const marked = done[service.id];
    if (typeof marked === "number" && Number.isFinite(marked)) last = Math.max(last, marked);
    const latest = latestLogForService(vehicle, logs, service);
    if (latest) last = Math.max(last, latest.mileage);
    next[service.id] = last;
  }
  return next;
}

export function lastDoneByVehicle(
  logs: MaintenanceLog[],
  done: Record<string, number>,
): Record<string, Record<string, number>> {
  const next: Record<string, Record<string, number>> = {};
  for (const vehicle of fleet) next[vehicle.id] = lastDoneMap(vehicle, logs, done);
  return next;
}

export function lastDateMap(vehicle: Vehicle, logs: MaintenanceLog[]): Record<string, string> {
  const next: Record<string, string> = {};
  for (const service of vehicle.services) {
    const latest = latestLogForService(vehicle, logs, service);
    if (latest) next[service.id] = latest.date;
  }
  return next;
}

export function lastDateByVehicle(logs: MaintenanceLog[]): Record<string, Record<string, string>> {
  const next: Record<string, Record<string, string>> = {};
  for (const vehicle of fleet) next[vehicle.id] = lastDateMap(vehicle, logs);
  return next;
}

export function parseMileage(raw: string, unit: Unit): number | null {
  const next = Number(raw.replace(/,/g, "").trim());
  if (!Number.isFinite(next) || next < 0) return null;
  return unit === "hours" ? Math.round(next * 10) / 10 : Math.round(next);
}

export function parseCost(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const next = Number(trimmed.replace(/[$,]/g, ""));
  if (!Number.isFinite(next) || next < 0) return undefined;
  return Math.round(next * 100) / 100;
}

export function formatLogDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatCost(cost: number): string {
  return cost.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export function newLogId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `log-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function buildLog(vehicle: Vehicle, draft: LogDraft, existingId?: string): MaintenanceLog | null {
  const mileage = parseMileage(draft.mileage, vehicle.unit);
  const cost = parseCost(draft.cost);
  if (mileage === null || cost === undefined) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return null;
  const picked = isOtherService(draft.serviceId)
    ? undefined
    : vehicle.services.find((item) => item.id === draft.serviceId);
  const serviceName = (picked?.name ?? draft.service).trim();
  if (!serviceName) return null;
  const matched = picked ?? matchService(vehicle, null, serviceName);
  return {
    id: existingId ?? newLogId(),
    vehicleId: vehicle.id,
    serviceId: matched?.id ?? null,
    service: matched?.name ?? serviceName,
    date: draft.date,
    mileage,
    notes: draft.notes.trim(),
    cost,
  };
}
