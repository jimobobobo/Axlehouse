import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import catalog from "../../src/lib/research-catalog.json" with { type: "json" };

function contactEmailLabel(email: string): string {
  const trimmed = email.trim();
  return trimmed ? trimmed : "Contact email coming soon";
}

type CatalogRow = {
  id: string;
  vehicles: string[];
  brand: string;
  productName: string;
  productUrl: string;
  listPriceUsd: number | { min: number; max: number } | null;
  rating: number | null;
  reviewCount: number | null;
  fitmentNote: string;
};

const TACOMA = "2016 Toyota Tacoma";
const RUNNER = "2023 Toyota 4Runner TRD Off-Road Premium";

function catalogPriceLabel(product: CatalogRow): string {
  const price = product.listPriceUsd;
  if (typeof price === "number") return price.toLocaleString("en-US", { style: "currency", currency: "USD" });
  if (price && typeof price === "object") {
    if (price.min !== price.max) {
      return `${price.min.toLocaleString("en-US", { style: "currency", currency: "USD" })} – ${price.max.toLocaleString("en-US", { style: "currency", currency: "USD" })}`;
    }
    return price.min.toLocaleString("en-US", { style: "currency", currency: "USD" });
  }
  return "Price not listed";
}

function ratingLabel(product: CatalogRow): string | null {
  if (product.rating !== null && product.reviewCount !== null && product.reviewCount > 0) {
    return `${product.rating} stars · ${product.reviewCount} reviews`;
  }
  if (product.rating !== null) return `${product.rating} stars`;
  return null;
}

function sellerHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "seller";
  }
}

const root = dirname(fileURLToPath(import.meta.url));
const repo = join(root, "../..");
const dist = join(root, "dist");
const config = JSON.parse(readFileSync(join(root, "config.json"), "utf8")) as {
  contactEmail: string;
  openAxlehouseUrl: string;
  founder: string;
  leadApi: string;
};

function stripJpeg(buf: Buffer): Buffer {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const parts: Buffer[] = [buf.subarray(0, 2)];
  let i = 2;
  while (i < buf.length - 1) {
    if (buf[i] !== 0xff) {
      parts.push(buf.subarray(i));
      break;
    }
    const marker = buf[i + 1];
    if (marker === 0xda) {
      parts.push(buf.subarray(i));
      break;
    }
    const len = buf.readUInt16BE(i + 2);
    const keep = marker === 0xe0 || (marker >= 0xc0 && marker <= 0xcf) || marker === 0xdb || marker === 0xdd;
    if (keep) parts.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return Buffer.concat(parts);
}

function stripPng(buf: Buffer): Buffer {
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return buf;
  const parts = [buf.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.subarray(i + 4, i + 8).toString("latin1");
    const next = i + 12 + len;
    if (!["tEXt", "zTXt", "iTXt", "eXIf", "tIME"].includes(type)) parts.push(buf.subarray(i, next));
    i = next;
    if (type === "IEND") break;
  }
  return Buffer.concat(parts);
}

function copySafeImage(from: string, to: string) {
  const raw = readFileSync(from);
  const stripped = from.endsWith(".png") ? stripPng(raw) : stripJpeg(raw);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, stripped);
}

function layout(title: string, body: string, path = "/"): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <meta name="description" content="Axlehouse is a digital garage for Tacoma and 4Runner builds, maintenance, and accessory shopping." />
  <link rel="stylesheet" href="${path === "/" ? "./" : "../".repeat(path.split("/").filter(Boolean).length)}styles.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Outfit:wght@380;500;600&display=swap" />
</head>
<body>
  <header><div class="wrap"><nav>
    <a href="/">Axlehouse</a>
    <a href="/accessories/">Accessories</a>
    <a href="/partners/">Partners</a>
    <a href="/feature-your-shop/">Feature your shop</a>
    <a href="/contact/">Contact</a>
  </nav></div></header>
  <main class="wrap">${body}</main>
  <footer><div class="wrap muted">
    <a href="/affiliate-disclosure/">Affiliate disclosure</a> ·
    <a href="/privacy/">Privacy</a> ·
    <a href="/terms/">Terms</a> ·
    <a href="/guides/tacoma/">Tacoma guide</a> ·
    <a href="/guides/4runner/">4Runner guide</a>
  </div></footer>
</body>
</html>`;
}

function writePage(rel: string, title: string, body: string) {
  const file = join(dist, rel, "index.html");
  mkdirSync(dirname(file), { recursive: true });
  const depthPath = rel ? `/${rel}/` : "/";
  writeFileSync(file, layout(title, body, depthPath));
}

function productCards(vehicle: "tacoma" | "4runner", limit = 8): string {
  const label = vehicle === "tacoma" ? TACOMA : RUNNER;
  return (catalog as CatalogRow[])
    .filter((product) => product.vehicles.includes(label))
    .slice(0, limit)
    .map((product) => {
      const rating = ratingLabel(product);
      const href = product.productUrl;
      const seller = sellerHost(href);
      return `<article class="card">
        <p class="kicker">${product.brand}</p>
        <h2 style="font-size:1.6rem">${product.productName}</h2>
        <p class="price">${catalogPriceLabel(product)}</p>
        ${rating ? `<p class="muted">${rating}</p>` : ""}
        <p class="muted">${product.fitmentNote}</p>
        <div style="display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem">
          <a class="btn ghost" href="${href}" target="_blank" rel="noopener" referrerpolicy="strict-origin">Shop at ${seller}</a>
        </div>
      </article>`;
    })
    .join("");
}

if (existsSync(dist)) rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
copyFileSync(join(root, "styles.css"), join(dist, "styles.css"));

copySafeImage(join(repo, "public/fleet/tacoma-build.png"), join(dist, "img/tacoma.png"));
copySafeImage(join(repo, "public/fleet/4runner.jpg"), join(dist, "img/4runner.jpg"));
copySafeImage(join(repo, "public/fleet/tacoma.jpg"), join(dist, "img/tacoma-studio.jpg"));

writePage(
  "",
  "Axlehouse",
  `<section class="hero">
    <p class="kicker">Digital garage</p>
    <h1>Axlehouse</h1>
    <p>Axlehouse is a web app where owners outfit Tacomas, 4Runners, and other rigs, track maintenance, and share a build card. Founder: ${config.founder}.</p>
    <p><a class="btn" href="${config.openAxlehouseUrl}">Open Axlehouse</a></p>
  </section>
  <section class="grid two">
    <figure class="shot"><img src="/img/tacoma.png" alt="Jimmy Garcia's modified Toyota Tacoma" /><figcaption class="muted" style="padding:.75rem">2016 Tacoma build photo from the app. No plate is shown.</figcaption></figure>
    <figure class="shot"><img src="/img/4runner.jpg" alt="Toyota 4Runner studio photo used in Axlehouse" /><figcaption class="muted" style="padding:.75rem">4Runner photo used in Axlehouse. The in-app build photo is omitted here because it shows a license plate.</figcaption></figure>
  </section>
  <section style="margin-top:2rem">
    <h2>Build cards</h2>
    <div class="grid two">
      <article class="card"><p class="kicker">Tacoma</p><h2 style="font-size:2rem">Trail Tacoma</h2><p class="muted">Tube sliders, lift, Baja Boss A/T, black wheels, TRD Pro-style grille.</p></article>
      <article class="card"><p class="kicker">4Runner</p><h2 style="font-size:2rem">Magnetic Gray 4Runner</h2><p class="muted">Step-style sliders, TRD wheels, TRD front skid, Falken Wildpeak A/T4W.</p></article>
    </div>
  </section>
  <section style="margin-top:2rem">
    <h2>Accessories preview</h2>
    <p class="muted">Catalog prices and review summaries only. No invented ratings.</p>
    <p><a class="btn ghost" href="/accessories/">Browse the shopping preview</a></p>
  </section>
  <section style="margin-top:2rem" class="grid two">
    <article class="card"><h2 style="font-size:2rem">Features</h2><p class="muted">Garage, accessory fitment, maintenance logs, and shareable build cards.</p></article>
    <article class="card"><h2 style="font-size:2rem">Planned pricing</h2><p>Free garage. Axlehouse Pro planned at $5.99/month or $49/year. Shop placement $49 for the first 30 days, then $99/month.</p></article>
  </section>`,
);

writePage(
  "accessories",
  "Accessories · Axlehouse",
  `<h1>Accessories</h1>
   <p class="muted">A shopping-style preview from the verified catalog. Seller buttons use the original product URLs while affiliate tags are empty.</p>
   <h2>Tacoma</h2>
   <div class="grid">${productCards("tacoma")}</div>
   <h2>4Runner</h2>
   <div class="grid">${productCards("4runner")}</div>`,
);

writePage(
  "affiliate-disclosure",
  "Affiliate disclosure · Axlehouse",
  `<h1>Affiliate disclosure</h1>
   <p class="note">We may earn a commission if you buy through some of these links, at no extra cost to you.</p>
   <p>Affiliate tags start empty. When a program is approved and turned on, Axlehouse may earn a commission. Sponsored placements are labeled Sponsored. Commissions do not change fitment, sorting, ratings, or review summaries.</p>
   <p>The Amazon Associate sentence appears next to Amazon offers only after Amazon links are active.</p>`,
);

writePage(
  "privacy",
  "Privacy · Axlehouse",
  `<h1>Privacy</h1>
   <p>The public showcase does not ask for an account. Feature-your-shop requests store the shop contact details you submit so an admin can review them. Those leads are deleted after 90 days unless you ask sooner.</p>
   <p>Click counts, if recorded, are daily totals by product, seller, and placement. They do not store a user ID, IP address, VIN, or location.</p>
   <p>The signed-in garage stores vehicles and maintenance on the device or account that owns them. Public pages do not show license plates, VINs, location metadata, addresses, or private maintenance documents.</p>`,
);

writePage(
  "terms",
  "Terms · Axlehouse",
  `<h1>Terms</h1>
   <p>Axlehouse is a planning tool. Fitment notes come from catalog research and still need a check against the vehicle in front of you. Seller pages control price and availability.</p>
   <p>Pro is not on sale yet. Planned pricing is $5.99/month or $49/year. Shop featuring is offered at $49 for the first 30 days, then $99/month, after terms are agreed. This site does not collect payment.</p>`,
);

writePage(
  "partners",
  "Partners · Axlehouse",
  `<h1>Partners</h1>
   <p>Local installation shops can be featured with one labeled Sponsored placement. Founding price: $49 for the first 30 days, then $99/month.</p>
   <p>No partner shops are listed yet.</p>
   <p><a class="btn" href="/feature-your-shop/">Feature your shop</a></p>
   <p class="muted">${contactEmailLabel(config.contactEmail)}</p>`,
);

writePage(
  "contact",
  "Contact · Axlehouse",
  `<h1>Contact</h1>
   <p>${contactEmailLabel(config.contactEmail)}</p>
   <p class="muted">Founder: ${config.founder}</p>`,
);

writePage(
  "feature-your-shop",
  "Feature your shop · Axlehouse",
  `<h1>Feature your shop</h1>
   <p>$49 for the first 30 days, then $99/month. This form does not collect payment and does not send the lead automatically.</p>
   <form class="card" id="lead-form">
     <label>Shop name<input name="shopName" required /></label>
     <label>Contact name<input name="contactName" required /></label>
     <label>Email<input name="email" type="email" required /></label>
     <label>Phone<input name="phone" /></label>
     <label>Region<input name="region" /></label>
     <label>Vehicles you service<input name="vehicles" /></label>
     <label>Message<textarea name="message" rows="4"></textarea></label>
     <label class="hp">Company website<input name="companyWebsite" tabindex="-1" autocomplete="off" /></label>
     <p><button class="btn" type="submit">Send request</button></p>
     <p id="lead-status" class="muted"></p>
   </form>
   <script>
     const form = document.getElementById("lead-form");
     form.addEventListener("submit", async (event) => {
       event.preventDefault();
       const data = Object.fromEntries(new FormData(form).entries());
       const status = document.getElementById("lead-status");
       try {
         const response = await fetch(${JSON.stringify(config.leadApi)}, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
         const body = await response.json();
         status.textContent = body.ok ? "Thanks. We will review this request." : (body.error || "Could not save.");
       } catch {
         status.textContent = "The request could not be sent from this static preview. Open Feature your shop in the Axlehouse app to submit.";
       }
     });
   </script>`,
);

writePage(
  "guides/tacoma",
  "Tacoma guide · Axlehouse",
  `<h1>Tacoma guide</h1>
   <p>Fitment notes below come from the Axlehouse catalog for a 2016 Tacoma. Confirm bed length, KDSS if equipped, and tire size before ordering.</p>
   <div class="grid">${productCards("tacoma", 6)}</div>`,
);

writePage(
  "guides/4runner",
  "4Runner guide · Axlehouse",
  `<h1>4Runner guide</h1>
   <p>Fitment notes below come from the Axlehouse catalog for a 2023 4Runner TRD Off-Road Premium. Confirm KDSS and tire size before ordering.</p>
   <div class="grid">${productCards("4runner", 6)}</div>`,
);

const avantlinkDir = join(root, "avantlink");
for (const name of readdirSync(avantlinkDir)) {
  if (name === "README.md") continue;
  copyFileSync(join(avantlinkDir, name), join(dist, name));
}

writeFileSync(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n");
console.log("Wrote", dist);
