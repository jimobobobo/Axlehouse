export const PROFILE_KEY = "axlehouse-profile";
export const LOT_KEY = "axlehouse-lot";

export type DistanceUnit = "miles" | "km";

export type ProfilePrefs = {
  ownerName: string;
  distanceUnit: DistanceUnit;
  notifications: boolean;
};

export const DEFAULT_PROFILE: ProfilePrefs = {
  ownerName: "Jimmy Garcia",
  distanceUnit: "miles",
  notifications: false,
};

export function parseProfile(raw: unknown): ProfilePrefs {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PROFILE };
  const data = raw as Record<string, unknown>;
  const ownerName = typeof data.ownerName === "string" && data.ownerName.trim() ? data.ownerName.trim() : DEFAULT_PROFILE.ownerName;
  const distanceUnit = data.distanceUnit === "km" ? "km" : "miles";
  const notifications = data.notifications === true;
  return { ownerName, distanceUnit, notifications };
}

export function readProfile(): ProfilePrefs {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? parseProfile(JSON.parse(raw) as unknown) : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function writeProfile(prefs: ProfilePrefs): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(prefs));
}

const KM_PER_MILE = 1.609344;

export function milesToKm(miles: number): number {
  return miles * KM_PER_MILE;
}

export function kmToMiles(km: number): number {
  return km / KM_PER_MILE;
}

export function displayDistance(value: number, vehicleUnit: "miles" | "hours", distanceUnit: DistanceUnit): number {
  if (vehicleUnit === "hours") return value;
  return distanceUnit === "km" ? milesToKm(value) : value;
}

export function storeDistance(value: number, vehicleUnit: "miles" | "hours", distanceUnit: DistanceUnit): number {
  if (vehicleUnit === "hours") return Math.round(value * 10) / 10;
  const miles = distanceUnit === "km" ? kmToMiles(value) : value;
  return Math.round(miles);
}

export function formatDistance(value: number, vehicleUnit: "miles" | "hours", distanceUnit: DistanceUnit): string {
  if (vehicleUnit === "hours") {
    return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} hours`;
  }
  const shown = displayDistance(value, vehicleUnit, distanceUnit);
  const unit = distanceUnit === "km" ? "km" : "miles";
  return `${Math.round(shown).toLocaleString()} ${unit}`;
}

export function distanceUnitLabel(vehicleUnit: "miles" | "hours", distanceUnit: DistanceUnit): string {
  if (vehicleUnit === "hours") return "Hours";
  return distanceUnit === "km" ? "Kilometers" : "Mileage";
}

export function exportLocalData(): string {
  const lot = localStorage.getItem(LOT_KEY);
  const profile = localStorage.getItem(PROFILE_KEY);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      lot: lot ? (JSON.parse(lot) as unknown) : null,
      profile: profile ? (JSON.parse(profile) as unknown) : DEFAULT_PROFILE,
    },
    null,
    2,
  );
}

export function resetLocalData(): void {
  localStorage.removeItem(LOT_KEY);
  localStorage.removeItem(PROFILE_KEY);
}
