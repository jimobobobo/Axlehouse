import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { spawnSync } from "node:child_process";

const dist = join(process.cwd(), "sites/public/dist");

describe("public site", () => {
  it("builds signed-out pages without private vehicle data", () => {
    const built = spawnSync(process.execPath, ["--experimental-strip-types", "sites/public/generate.ts"], {
      encoding: "utf8",
    });
    assert.equal(built.status, 0, built.stderr);
    const pages = [
      "index.html",
      "accessories/index.html",
      "affiliate-disclosure/index.html",
      "privacy/index.html",
      "terms/index.html",
      "partners/index.html",
      "contact/index.html",
      "feature-your-shop/index.html",
    ];
    for (const page of pages) {
      const html = readFileSync(join(dist, page), "utf8");
      assert.match(html, /Axlehouse/);
      assert.doesNotMatch(html, /noindex/i);
      assert.doesNotMatch(html, /\b[A-HJ-NPR-Z0-9]{17}\b/);
      assert.doesNotMatch(html, /TEXAS/);
      assert.doesNotMatch(html, /4runner\.jpg/);
      assert.doesNotMatch(html, /tacoma-studio/);
      assert.doesNotMatch(html, /No plate is shown/);
      assert.doesNotMatch(html, /build photo is omitted/);
      assert.doesNotMatch(html, /affiliate tags are empty/);
      assert.doesNotMatch(html, /does not send the lead automatically/);
    }
    const home = readFileSync(join(dist, "index.html"), "utf8");
    assert.match(home, /Jimmy Garcia/);
    assert.match(home, /\$5\.99\/month/);
    assert.match(home, /Jimmy's 2016 Tacoma: Rhino Liner tube sliders, Bilstein 5100 lift, Baja Boss A\/T/);
    assert.match(home, /Jimmy's 2023 4Runner TRD Off-Road Premium/);
    assert.match(home, /\/img\/4runner\.png/);
    assert.match(home, /\/img\/tacoma\.png/);
    assert.equal(existsSync(join(dist, "img/4runner.png")), true);
    assert.equal(existsSync(join(dist, "img/4runner.jpg")), false);
    const feature = readFileSync(join(dist, "feature-your-shop/index.html"), "utf8");
    assert.match(feature, /\$49 for your first 30 days, then \$99\/month/);
    assert.match(feature, /No payment is taken here/);
    assert.match(feature, /class="hp"/);
    const contact = readFileSync(join(dist, "contact/index.html"), "utf8");
    assert.match(contact, /Contact email coming soon/);
    const partners = readFileSync(join(dist, "partners/index.html"), "utf8");
    assert.match(partners, /\$49 for the first 30 days/);
    assert.doesNotMatch(partners, /placeholder/i);
    assert.equal(existsSync(join(dist, "avantlink")), false);
    const accessories = readFileSync(join(dist, "accessories/index.html"), "utf8");
    assert.match(accessories, /Shop at /);
    assert.doesNotMatch(accessories, /tag=axlehouse/);
  });
});
