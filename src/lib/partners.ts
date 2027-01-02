export type PartnerType = "brand" | "shop";

export type Partner = {
  id: string;
  name: string;
  type: PartnerType;
  vehicles: string[];
  categories: string[];
  region: string;
  destinationUrl: string;
  startsOn: string;
  endsOn: string;
  enabled: boolean;
};

/** Starts empty. No placeholder businesses. */
export const PARTNERS: Partner[] = [];

export function activePartners(today = new Date().toISOString().slice(0, 10)): Partner[] {
  return PARTNERS.filter(
    (partner) =>
      partner.enabled &&
      partner.startsOn <= today &&
      partner.endsOn >= today &&
      partner.destinationUrl.startsWith("https://"),
  );
}

export function sponsoredForScreen(vehicleId: string, category?: string): Partner | null {
  const match = activePartners().find((partner) => {
    if (partner.vehicles.length && !partner.vehicles.includes(vehicleId)) return false;
    if (category && partner.categories.length && !partner.categories.includes(category)) return false;
    return true;
  });
  return match ?? null;
}
