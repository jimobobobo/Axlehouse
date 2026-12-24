export type WeatherKind = "ice" | "snow" | "rain" | "storm" | "fog" | "cloud" | "clear" | "night";

export type WeatherNow = {
  kind: WeatherKind;
  label: string;
  tempF: number | null;
  windMph: number | null;
  place: string;
  isDay: boolean;
  live: boolean;
};

export type PlaceHit = {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
};

export const ICE_LOT: WeatherNow = {
  kind: "ice",
  label: "Freezing rain",
  tempF: null,
  windMph: null,
  place: "On the lot",
  isDay: true,
  live: false,
};

export const SHOWCASE_LOT: WeatherNow = {
  kind: "clear",
  label: "Golden hour",
  tempF: null,
  windMph: null,
  place: "Showcase lot",
  isDay: true,
  live: false,
};

type Current = {
  temperature_2m: number;
  weather_code: number;
  wind_speed_10m: number;
  is_day: number;
};

function describe(code: number, isDay: boolean): { kind: WeatherKind; label: string } {
  if (code === 56 || code === 57 || code === 66 || code === 67) {
    return { kind: "ice", label: "Freezing rain" };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { kind: "snow", label: "Snow" };
  }
  if (code >= 95) return { kind: "storm", label: "Thunderstorm" };
  if ((code >= 51 && code <= 65) || (code >= 80 && code <= 82)) {
    return { kind: "rain", label: "Rain" };
  }
  if (code === 45 || code === 48) return { kind: "fog", label: "Fog" };
  if (code === 0) {
    return isDay ? { kind: "clear", label: "Clear" } : { kind: "night", label: "Clear" };
  }
  if (!isDay) return { kind: "night", label: "Cloudy" };
  if (code <= 3) return { kind: "cloud", label: "Cloudy" };
  return { kind: "cloud", label: "Overcast" };
}

export async function fetchWeather(lat: number, lon: number, place: string): Promise<WeatherNow> {
  const url =
    "https://api.open-meteo.com/v1/forecast?latitude=" +
    lat +
    "&longitude=" +
    lon +
    "&current=temperature_2m,weather_code,wind_speed_10m,is_day" +
    "&temperature_unit=fahrenheit&wind_speed_unit=mph";
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather unavailable");
  const json = (await res.json()) as { current?: Current };
  const current = json.current;
  if (!current) throw new Error("Weather unavailable");
  const isDay = current.is_day === 1;
  const described = describe(current.weather_code, isDay);
  return {
    ...described,
    tempF: Math.round(current.temperature_2m),
    windMph: Math.round(current.wind_speed_10m),
    place,
    isDay,
    live: true,
  };
}

export async function searchPlaces(query: string): Promise<PlaceHit[]> {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(query) +
    "&count=5&language=en&format=json";
  const res = await fetch(url);
  if (!res.ok) return [];
  const json = (await res.json()) as { results?: PlaceHit[] };
  return json.results ?? [];
}

export function placeLabel(hit: PlaceHit): string {
  return hit.admin1 ? `${hit.name}, ${hit.admin1}` : `${hit.name}`;
}
