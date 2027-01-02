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
      assert.doesNotMatch(html, /4runner-build/);
    }
    const home = readFileSync(join(dist, "index.html"), "utf8");
    assert.match(home, /Jimmy Garcia/);
    assert.match(home, /\$5\.99\/month/);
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
