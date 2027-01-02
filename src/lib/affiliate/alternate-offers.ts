import type { SellerOffer } from "@/lib/accessory-catalog";

const BAJA_FOG =
  "https://www.bajadesigns.com/products/squadron-r-2-0-sport-fog-pocket-light-kit-toyota-2010-24-4runner-2012-23-tacoma-2014-21-tundra/";
const PRINSU_4RUNNER = "https://prinsu.com/product/prinsu-pro-toyota-4runner-full-roof-rack-2010-current/";

/**
 * Alternate sellers keyed by catalog ID so re-importing research-catalog.json
 * does not erase them. Prices stay off unless that seller's own price was recorded.
 */
export const ALTERNATE_OFFERS: Record<string, SellerOffer[]> = {
  "lt-baja-squadron-r-fog-tacoma": [
    {
      id: "baja-official",
      seller: "Baja Designs",
      url: BAJA_FOG,
      kind: "product",
      showAsPlainLink: true,
      sourceUrl: BAJA_FOG,
    },
  ],
  "lt-baja-squadron-r-fog-4runner": [
    {
      id: "baja-official",
      seller: "Baja Designs",
      url: BAJA_FOG,
      kind: "product",
      showAsPlainLink: true,
      sourceUrl: BAJA_FOG,
    },
  ],
  "rr-prinsu-pro-4runner": [
    {
      id: "prinsu-official",
      seller: "Prinsu",
      url: PRINSU_4RUNNER,
      kind: "product",
      showAsPlainLink: true,
      sourceUrl: PRINSU_4RUNNER,
    },
  ],
  "ti-baja-boss-at": [
    {
      id: "simpletire",
      seller: "SimpleTire",
      url: "https://simpletire.com/brands/mickey-thompson-tires/baja-boss-a-t",
      kind: "product",
      sourceUrl: "https://simpletire.com/brands/mickey-thompson-tires/baja-boss-a-t",
    },
  ],
  "ti-wildpeak-at4w": [
    {
      id: "simpletire",
      seller: "SimpleTire",
      url: "https://simpletire.com/brands/falken-tires/wildpeak-a-t4w",
      kind: "product",
      sourceUrl: "https://simpletire.com/brands/falken-tires/wildpeak-a-t4w",
    },
    {
      id: "tirerack",
      seller: "Tire Rack",
      url: "https://www.tirerack.com/tires/Spec.jsp?tireMake=Falken&tireModel=WildPeak+A%2FT4W",
      kind: "product",
      sourceUrl: "https://www.tirerack.com/tires/Spec.jsp?tireMake=Falken&tireModel=WildPeak+A%2FT4W",
    },
  ],
  "ti-bfg-ko3": [
    {
      id: "simpletire",
      seller: "SimpleTire",
      url: "https://simpletire.com/brands/bfgoodrich-tires/all-terrain-t-a-ko3",
      kind: "product",
      sourceUrl: "https://simpletire.com/brands/bfgoodrich-tires/all-terrain-t-a-ko3",
    },
  ],
  "ti-toyo-at3": [
    {
      id: "simpletire",
      seller: "SimpleTire",
      url: "https://simpletire.com/brands/toyo-tires/open-country-a-t-iii",
      kind: "product",
      sourceUrl: "https://simpletire.com/brands/toyo-tires/open-country-a-t-iii",
    },
  ],
  "ti-nitto-ridge-grappler": [
    {
      id: "simpletire",
      seller: "SimpleTire",
      url: "https://simpletire.com/brands/nitto-tires/ridge-grappler",
      kind: "product",
      sourceUrl: "https://simpletire.com/brands/nitto-tires/ridge-grappler",
    },
  ],
};

export function searchOffers(productId: string, brand: string, name: string): SellerOffer[] {
  const query = `${brand} ${name}`.trim();
  return [
    {
      id: "amazon-search",
      seller: "Amazon",
      url: `https://www.amazon.com/s?k=${encodeURIComponent(query)}`,
      kind: "search",
      programId: "amazon",
    },
    {
      id: "ebay-search",
      seller: "eBay",
      url: `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}`,
      kind: "search",
      programId: "ebay",
    },
  ];
}

export function alternatesFor(productId: string, brand: string, name: string): SellerOffer[] {
  return [...(ALTERNATE_OFFERS[productId] ?? []), ...searchOffers(productId, brand, name)];
}
