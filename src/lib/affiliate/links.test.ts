import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { AFFILIATE_CONFIG, cloneAffiliateConfig } from "./config.ts";
import { parseSafeHttpsUrl, resolveOffer } from "./links.ts";

const researchCatalog = JSON.parse(readFileSync(new URL("../research-catalog.json", import.meta.url), "utf8")) as {
  id: string;
  productUrl: string;
}[];

describe("affiliate links", () => {
  it("keeps every primary link equal to the original productUrl when config is empty", () => {
    assert.equal(researchCatalog.length, 100);
    for (const raw of researchCatalog) {
      const resolved = resolveOffer(
        null,
        { id: "primary", seller: "seller", url: raw.productUrl, kind: "product" },
        "product",
        AFFILIATE_CONFIG,
      );
      assert.equal(resolved.href, raw.productUrl);
      assert.equal(resolved.isAffiliate, false);
    }
  });

  it("sets an Amazon tag once and keeps query strings and fragments", () => {
    const config = cloneAffiliateConfig();
    config.enabled = true;
    config.tags.amazon = "axlehouse-20";
    const amazon = config.merchants.find((item) => item.id === "amazon")!;
    amazon.enabled = true;
    amazon.query = { tag: "axlehouse-20" };
    const offer = {
      id: "amazon-search",
      seller: "Amazon",
      url: "https://www.amazon.com/s?k=brake+pads&ref=nb_sb_noss#reviews",
      kind: "search" as const,
    };
    const first = resolveOffer(null, offer, "product", config);
    assert.ok(first.href);
    const url = new URL(first.href);
    assert.equal(url.searchParams.get("k"), "brake pads");
    assert.equal(url.searchParams.get("tag"), "axlehouse-20");
    assert.equal(url.hash, "#reviews");
    const second = resolveOffer(null, { ...offer, url: first.href }, "product", config);
    assert.equal(new URL(second.href!).searchParams.get("tag"), "axlehouse-20");
    assert.equal([...new URL(second.href!).searchParams.getAll("tag")].length, 1);
  });

  it("rewrites each network template with reserved destination characters", () => {
    const destination = "https://www.example-seller.com/part?fit=tacoma&sku=1#details";
    const config = cloneAffiliateConfig();
    config.enabled = true;
    config.tags.avantlink = "site-1";
    const baja = config.merchants.find((item) => item.id === "avantlink-baja")!;
    baja.enabled = true;
    baja.merchantId = "11111111-1111-1111-1111-111111111111";
    baja.sellerHosts = ["example-seller.com"];
    const resolved = resolveOffer(
      null,
      { id: "primary", seller: "Example", url: destination, kind: "product" },
      "product",
      config,
    );
    assert.ok(resolved.href);
    const wrapped = new URL(resolved.href);
    assert.equal(wrapped.hostname, "www.avantlink.com");
    assert.equal(wrapped.searchParams.get("url"), destination);
    assert.equal(wrapped.searchParams.get("website_id"), "site-1");
    assert.match(wrapped.searchParams.get("ctc") ?? "", /\.product$/);
  });

  it("rejects unsafe and look-alike URLs", () => {
    assert.equal(parseSafeHttpsUrl("javascript:alert(1)"), null);
    assert.equal(parseSafeHttpsUrl("http://www.amazon.com/dp/B000"), null);
    assert.equal(parseSafeHttpsUrl("https://user:pass@www.amazon.com/dp/B000"), null);
    const config = cloneAffiliateConfig();
    config.enabled = true;
    config.tags.amazon = "axlehouse-20";
    config.merchants.find((item) => item.id === "amazon")!.enabled = true;
    const resolved = resolveOffer(
      null,
      { id: "primary", seller: "Lookalike", url: "https://amazon.com.example.org/dp/B000", kind: "product" },
      "product",
      config,
    );
    assert.equal(resolved.href, "https://amazon.com.example.org/dp/B000");
    assert.equal(resolved.isAffiliate, false);
  });

  it("does not tag links when a network id exists without merchant approval, and leaves RockAuto untagged", () => {
    const config = cloneAffiliateConfig();
    config.enabled = true;
    config.tags.amazon = "axlehouse-20";
    const unresolved = resolveOffer(
      null,
      { id: "amazon-search", seller: "Amazon", url: "https://www.amazon.com/s?k=tire", kind: "search" },
      "product",
      config,
    );
    assert.equal(unresolved.isAffiliate, false);
    assert.equal(unresolved.href, "https://www.amazon.com/s?k=tire");

    const rock = resolveOffer(
      null,
      { id: "rockauto", seller: "RockAuto", url: "https://www.rockauto.com/en/catalog/toyota,2016,tacoma", kind: "product" },
      "maintenance",
      config,
    );
    assert.equal(rock.href, "https://www.rockauto.com/en/catalog/toyota,2016,tacoma");
    assert.equal(rock.isAffiliate, false);
  });
});
