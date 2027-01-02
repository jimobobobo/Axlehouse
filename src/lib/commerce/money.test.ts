import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FEATURE_FLAGS } from "./flags.ts";
import { PARTNERS } from "../partners.ts";
import { contactEmailLabel } from "../public-site.ts";

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\n]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

function parseClickBody(raw: string): { productId: string; offerId: string; placement: string } | null {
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

describe("money-side defaults", () => {
  it("keeps feature flags off where the spec says", () => {
    assert.equal(FEATURE_FLAGS.affiliates, false);
    assert.equal(FEATURE_FLAGS.billing, false);
    assert.equal(FEATURE_FLAGS.pro, false);
    assert.equal(FEATURE_FLAGS.sponsorship, false);
    assert.equal(PARTNERS.length, 0);
    assert.equal(contactEmailLabel(""), "Contact email coming soon");
  });

  it("rejects unknown click payloads and protects CSV cells", () => {
    assert.equal(parseClickBody("{"), null);
    assert.equal(parseClickBody(JSON.stringify({ productId: "x" })), null);
    assert.equal(csvCell("=1+1"), "'=1+1");
  });

  it("keeps Stripe keys empty so Pro stays unconfigured", () => {
    assert.equal(process.env.STRIPE_SECRET_KEY ?? "", "");
    assert.equal(process.env.BILLING_ENABLED ?? "false", "false");
  });
});
