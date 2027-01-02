/** Public showcase settings. Empty contact email shows the coming-soon line. */
export const PUBLIC_SITE = {
  contactEmail: "",
  openAxlehouseUrl: "https://axlehouse.apps.grok.bot",
  founder: "Jimmy Garcia",
} as const;

export function contactEmailLabel(email = PUBLIC_SITE.contactEmail): string {
  const trimmed = email.trim();
  return trimmed ? trimmed : "Contact email coming soon";
}
