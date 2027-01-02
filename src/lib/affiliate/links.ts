import type { CatalogProduct, SellerOffer } from "../accessory-catalog.ts";
import type { AffiliateConfig, MerchantProgram, Network } from "./config.ts";

export type Placement = "product" | "shared_build" | "public_guide" | "maintenance" | "sponsored";

export type ResolvedOffer = {
  href: string | null;
  isAffiliate: boolean;
  programId: string | null;
  network: Network | null;
  offerId: string;
};

const ROCKAUTO_HOSTS = new Set(["rockauto.com"]);
const AMAZON_HOSTS = new Set(["amazon.com"]);
const CONFLICTING_PARAMS = [
  "tag",
  "campid",
  "customid",
  "mkevt",
  "mkcid",
  "mkrid",
  "siteid",
  "toolid",
  "ref",
  "aff",
  "affiliate",
  "aff_id",
  "irclickid",
  "cjevent",
  "clickid",
  "website_id",
  "merchant_id",
];

export function normalizeHost(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, "");
}

export function parseSafeHttpsUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (!url.hostname) return null;
    return url;
  } catch {
    return null;
  }
}

export function sellerDisplayName(url: string, configured?: string): string {
  if (configured?.trim()) return configured.trim();
  const parsed = parseSafeHttpsUrl(url);
  if (!parsed) return "seller";
  const host = normalizeHost(parsed.hostname);
  const labels: Record<string, string> = {
    "amazon.com": "Amazon",
    "ebay.com": "eBay",
    "prinsu.com": "Prinsu",
    "bajadesigns.com": "Baja Designs",
    "simpletire.com": "SimpleTire",
    "tirerack.com": "Tire Rack",
    "rockauto.com": "RockAuto",
    "nvmos.com": "NVMOS",
    "cbioffroadfab.com": "CBI Offroad",
    "tacomalifestyle.com": "Tacoma Lifestyle",
    "4runnerlifestyle.com": "4Runner Lifestyle",
  };
  return labels[host] ?? host;
}

function tagFor(program: MerchantProgram, config: AffiliateConfig): string {
  if (program.network === "direct") {
    if (program.id === "direct-prinsu") return config.tags.direct.prinsu;
    if (program.id === "direct-cbi") return config.tags.direct.cbi;
    if (program.id === "direct-nvmos") return config.tags.direct.nvmos;
    if (program.id === "direct-diode") return config.tags.direct.diodeDynamics;
    return "";
  }
  return config.tags[program.network] ?? "";
}

function requiredIdsPresent(program: MerchantProgram, config: AffiliateConfig): boolean {
  const tag = tagFor(program, config).trim();
  if (program.network === "amazon" || program.network === "ebay" || program.network === "direct") {
    return Boolean(tag);
  }
  if (program.network === "avantlink") {
    return Boolean(tag && program.merchantId?.trim() && program.trackingTemplate?.includes("{url}"));
  }
  if (program.trackingTemplate) {
    return Boolean(tag && program.trackingTemplate.includes("{url}"));
  }
  return Boolean(tag);
}

export function programIsActive(program: MerchantProgram, config: AffiliateConfig): boolean {
  if (!config.enabled || !program.enabled) return false;
  if (!requiredIdsPresent(program, config)) {
    return false;
  }
  return true;
}

export function activePrograms(config: AffiliateConfig): MerchantProgram[] {
  return config.merchants.filter((program) => programIsActive(program, config));
}

export function anyAffiliateActive(config: AffiliateConfig): boolean {
  return activePrograms(config).length > 0;
}

export function amazonAffiliateActive(config: AffiliateConfig): boolean {
  return activePrograms(config).some((program) => program.network === "amazon");
}

function hostMatches(host: string, allowed: string[]): boolean {
  const normalized = normalizeHost(host);
  return allowed.some((item) => normalizeHost(item) === normalized);
}

function matchProgram(host: string, config: AffiliateConfig, category?: string): MerchantProgram | null {
  const normalized = normalizeHost(host);
  if (ROCKAUTO_HOSTS.has(normalized)) return null;
  for (const program of config.merchants) {
    if (!hostMatches(normalized, program.sellerHosts)) continue;
    if (program.categories?.length && category && !program.categories.includes(category)) continue;
    return program;
  }
  return null;
}

function subId(productId: string, placement: Placement): string {
  return `${productId}.${placement}`.replace(/[^a-zA-Z0-9._-]/g, "");
}

function applyTemplate(
  template: string,
  values: { url: string; subid: string; tag: string; merchantId: string },
): string | null {
  const matches = template.match(/\{url\}/g) ?? [];
  if (matches.length !== 1) return null;
  const filled = template
    .replaceAll("{url}", encodeURIComponent(values.url))
    .replaceAll("{subid}", encodeURIComponent(values.subid))
    .replaceAll("{tag}", encodeURIComponent(values.tag))
    .replaceAll("{merchant_id}", encodeURIComponent(values.merchantId));
  if (/\{[a-z0-9_]+\}/i.test(filled)) return null;
  return filled;
}

function rewriteQuery(original: URL, program: MerchantProgram, config: AffiliateConfig, productId: string, placement: Placement): string {
  const next = new URL(original.toString());
  for (const key of CONFLICTING_PARAMS) next.searchParams.delete(key);
  const tag = tagFor(program, config).trim();
  if (program.network === "amazon") {
    next.searchParams.set("tag", tag);
  } else if (program.network === "ebay") {
    next.searchParams.set("mkevt", "1");
    next.searchParams.set("mkcid", "1");
    next.searchParams.set("mkrid", "711-53200-19255-0");
    next.searchParams.set("siteid", "0");
    next.searchParams.set("toolid", "10001");
    next.searchParams.set("campid", tag);
    next.searchParams.set("customid", subId(productId, placement));
  } else if (program.query) {
    for (const [key, value] of Object.entries(program.query)) {
      const resolved = value || (key === "ref" || key === "tag" || key === "campid" ? tag : value);
      if (resolved) next.searchParams.set(key, resolved);
    }
    if (tag && !program.query.ref && program.network === "direct") next.searchParams.set("ref", tag);
  }
  next.hash = original.hash;
  return next.toString();
}

function alreadyWrapped(url: URL, program: MerchantProgram): boolean {
  const host = normalizeHost(url.hostname);
  return Boolean(program.trackingHosts?.some((item) => normalizeHost(item) === host || host.endsWith(`.${normalizeHost(item)}`)));
}

export function resolveOffer(
  product: CatalogProduct | null,
  offer: SellerOffer,
  placement: Placement,
  config: AffiliateConfig,
): ResolvedOffer {
  const offerId = offer.id;
  const parsed = parseSafeHttpsUrl(offer.url);
  if (!parsed) {
    return { href: null, isAffiliate: false, programId: null, network: null, offerId };
  }

  const host = normalizeHost(parsed.hostname);
  if (ROCKAUTO_HOSTS.has(host) || placement === "maintenance") {
    return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
  }

  if (!config.enabled) {
    return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
  }

  const program = matchProgram(parsed.hostname, config, product?.category);
  if (!program || !programIsActive(program, config)) {
    return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
  }

  if (program.network === "amazon" && !AMAZON_HOSTS.has(host)) {
    return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
  }

  if (program.trackingTemplate) {
    if (alreadyWrapped(parsed, program)) {
      return { href: offer.url, isAffiliate: true, programId: program.id, network: program.network, offerId };
    }
    const wrapped = applyTemplate(program.trackingTemplate, {
      url: offer.url,
      subid: subId(product?.id ?? offer.id, placement),
      tag: tagFor(program, config).trim(),
      merchantId: program.merchantId?.trim() ?? "",
    });
    const wrappedUrl = wrapped ? parseSafeHttpsUrl(wrapped) : null;
    if (!wrapped || !wrappedUrl || !program.trackingHosts?.length || !hostMatches(wrappedUrl.hostname, program.trackingHosts)) {
      return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
    }
    return { href: wrapped, isAffiliate: true, programId: program.id, network: program.network, offerId };
  }

  const rewritten = rewriteQuery(parsed, program, config, product?.id ?? offer.id, placement);
  const rewrittenUrl = parseSafeHttpsUrl(rewritten);
  if (!rewrittenUrl || !hostMatches(rewrittenUrl.hostname, program.sellerHosts)) {
    return { href: offer.url, isAffiliate: false, programId: null, network: null, offerId };
  }
  return { href: rewritten, isAffiliate: true, programId: program.id, network: program.network, offerId };
}

export function offerIsVisible(offer: SellerOffer, product: CatalogProduct | null, config: AffiliateConfig): boolean {
  if (offer.id === "primary") return true;
  if (offer.showAsPlainLink) return true;
  const resolved = resolveOffer(product, offer, "product", config);
  return resolved.isAffiliate;
}

export function visibleOffers(product: CatalogProduct, config: AffiliateConfig): SellerOffer[] {
  return product.offers.filter((offer) => offerIsVisible(offer, product, config));
}

export function displayedOfferIsAffiliate(product: CatalogProduct, config: AffiliateConfig, placement: Placement = "product"): boolean {
  return visibleOffers(product, config).some((offer) => resolveOffer(product, offer, placement, config).isAffiliate);
}
