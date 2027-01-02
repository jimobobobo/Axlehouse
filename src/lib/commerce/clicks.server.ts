import { productById } from "@/lib/accessory-catalog";
import { resolveAffiliateConfig } from "@/lib/affiliate/config.server";
import { parseSafeHttpsUrl, resolveOffer, type Placement } from "@/lib/affiliate/links";
import { dbSource, getSql } from "@/lib/db";
import { env, isWorkspacePreview } from "@/lib/env.server";
import { fleet } from "@/lib/fleet";

export const PLACEMENTS: Placement[] = ["product", "shared_build", "public_guide", "maintenance", "sponsored"];

const hits = new Map<string, { count: number; reset: number }>();

export function chicagoDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\n]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

type ClickInput = { productId: string; offerId: string; placement: string };

export function parseClickBody(raw: string): ClickInput | null {
  if (raw.length > 1024) return null;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (typeof data.productId !== "string" || typeof data.offerId !== "string" || typeof data.placement !== "string") {
      return null;
    }
    return { productId: data.productId, offerId: data.offerId, placement: data.placement };
  } catch {
    return null;
  }
}

export async function recordSellerClick(input: ClickInput): Promise<{ ok: boolean; error?: string }> {
  if (!PLACEMENTS.includes(input.placement as Placement)) return { ok: false, error: "bad placement" };

  const config = resolveAffiliateConfig();
  let sellerHost = "";
  let programId = "";
  let isAffiliate = false;

  if (input.placement === "maintenance") {
    const vehicle = fleet.find((item) => item.rockauto && (input.productId === "maintenance" || input.productId === item.id));
    const rockauto = vehicle?.rockauto ?? fleet.find((item) => item.rockauto)?.rockauto;
    if (!rockauto || input.offerId !== "rockauto") return { ok: false, error: "unknown offer" };
    const parsed = parseSafeHttpsUrl(rockauto);
    if (!parsed) return { ok: false, error: "unsafe url" };
    sellerHost = parsed.hostname.replace(/^www\./, "");
  } else {
    const product = productById(input.productId);
    if (!product) return { ok: false, error: "unknown product" };
    const offer = product.offers.find((item) => item.id === input.offerId);
    if (!offer) return { ok: false, error: "unknown offer" };
    const resolved = resolveOffer(product, offer, input.placement as Placement, config);
    if (!resolved.href) return { ok: false, error: "unsafe url" };
    const parsed = parseSafeHttpsUrl(offer.url);
    sellerHost = parsed ? parsed.hostname.replace(/^www\./, "") : "";
    programId = resolved.programId ?? "";
    isAffiliate = resolved.isAffiliate;
  }

  if (isWorkspacePreview() && env("RECORD_PREVIEW_CLICKS") !== "true") {
    return { ok: true };
  }

  try {
    const sql = await getSql();
    const day = chicagoDay();
    await sql`
      INSERT INTO seller_click_daily (day, product_id, offer_id, program_id, seller_host, placement, is_affiliate, clicks)
      VALUES (${day}, ${input.productId}, ${input.offerId}, ${programId}, ${sellerHost}, ${input.placement}, ${isAffiliate}, 1)
      ON CONFLICT (day, product_id, offer_id, program_id, seller_host, placement, is_affiliate)
      DO UPDATE SET clicks = seller_click_daily.clicks + 1
    `;
    return { ok: true };
  } catch (error) {
    console.warn("[commerce] click tracking failed", error instanceof Error ? error.message : "error");
    return { ok: true };
  }
}

export type ClickReportRow = {
  day: string;
  product_id: string;
  offer_id: string;
  program_id: string;
  seller_host: string;
  placement: string;
  is_affiliate: boolean;
  clicks: number;
};

export async function loadClickReport(days: number): Promise<{ rows: ClickReportRow[]; durable: boolean }> {
  const sql = await getSql();
  const rows = await sql<ClickReportRow>`
    SELECT day::text as day, product_id, offer_id, program_id, seller_host, placement, is_affiliate, clicks
    FROM seller_click_daily
    WHERE day >= (CURRENT_DATE - ${days}::int)
    ORDER BY day DESC, clicks DESC
  `;
  return { rows, durable: dbSource === "neon" };
}
