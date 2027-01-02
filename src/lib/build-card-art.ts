import { bakeLook, boundsOf, cutoutFrom } from "@/lib/cutout";
import type { BuildSnapshot } from "@/lib/build-share";
import { cardCopy, vehicleById } from "@/lib/build-share";
import { vehiclePhoto, type Mods, type Vehicle } from "@/lib/fleet";

const CUTOUTS: Record<string, string> = {
  tacoma: "/cards/tacoma-cut.png",
  "4runner": "/cards/4runner-cut.png",
};

const CARD_W = 1080;

export async function prepareVehicleArt(vehicle: Vehicle, mods: Mods): Promise<HTMLCanvasElement> {
  const src =
    vehicle.id === "4runner" && mods.armor && vehicle.imageArmor
      ? vehiclePhoto(vehicle, mods)
      : (CUTOUTS[vehicle.id] ?? vehicle.image);
  const img = await loadImage(src);
  const keyed = CUTOUTS[vehicle.id] || vehicle.imageArmor ? copyImage(img) : cutoutFrom(img);
  return cropToBounds(bakeLook(keyed, boundsOf(keyed), mods, vehicle.id));
}

function cropToBounds(source: HTMLCanvasElement): HTMLCanvasElement {
  const box = boundsOf(source);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, box.w);
  canvas.height = Math.max(1, box.h);
  const ctx = canvas.getContext("2d");
  ctx?.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return canvas;
}

type TagRow = { tags: { text: string; width: number }[]; height: number };

function wrapTags(ctx: CanvasRenderingContext2D, tags: string[], maxWidth: number): TagRow[] {
  ctx.font = "500 22px Outfit, sans-serif";
  const rows: TagRow[] = [];
  let current: { text: string; width: number }[] = [];
  let used = 0;
  for (const tag of tags) {
    const width = Math.min(maxWidth, ctx.measureText(tag).width + 32);
    if (current.length && used + width > maxWidth) {
      rows.push({ tags: current, height: 52 });
      current = [];
      used = 0;
    }
    current.push({ text: tag, width });
    used += width + 12;
  }
  if (current.length) rows.push({ tags: current, height: 52 });
  return rows;
}

export async function renderBuildCard(snapshot: BuildSnapshot): Promise<HTMLCanvasElement> {
  const vehicle = vehicleById(snapshot.vehicleId);
  const copy = cardCopy(snapshot);
  if (!vehicle || !copy) throw new Error("Unknown build");

  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("Canvas unavailable");
  const tagRows = wrapTags(measure, copy.tags, CARD_W - 160);
  const panelH = 108 + tagRows.length * 52 + 28;
  const CARD_H = 1008 + panelH + 86;

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const [, art] = await Promise.all([document.fonts.ready, prepareVehicleArt(vehicle, snapshot.mods)]);

  drawStudio(ctx, CARD_H);
  drawHeader(ctx, copy);
  drawVehicle(ctx, art, vehicle);
  drawPanel(ctx, copy, tagRows, panelH, CARD_H);
  return canvas;
}

export async function cardPngBlob(snapshot: BuildSnapshot): Promise<Blob> {
  const canvas = await renderBuildCard(snapshot);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not make the card image");
  return blob;
}

function copyImage(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx?.drawImage(img, 0, 0);
  return canvas;
}

function drawStudio(ctx: CanvasRenderingContext2D, height: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#1c140e");
  bg.addColorStop(0.46, "#120e0c");
  bg.addColorStop(1, "#0b0908");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, height);

  const glow = ctx.createRadialGradient(CARD_W / 2, height * 0.4, 40, CARD_W / 2, height * 0.4, 460);
  glow.addColorStop(0, "rgba(224,177,90,0.2)");
  glow.addColorStop(1, "rgba(224,177,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, height);
}

function drawHeader(ctx: CanvasRenderingContext2D, copy: NonNullable<ReturnType<typeof cardCopy>>) {
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#e0b15a";
  ctx.font = "600 22px Outfit, sans-serif";
  ctx.letterSpacing = "0.22em";
  ctx.fillText("AXLEHOUSE", 64, 78);
  ctx.textAlign = "right";
  ctx.fillText("BUILD CARD", CARD_W - 64, 78);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0px";

  ctx.fillStyle = "#ffffff";
  const lines = wrapName(copy.name);
  ctx.font = lines.length > 1 ? "600 40px Outfit, sans-serif" : "600 56px Outfit, sans-serif";
  const nameY = lines.length > 1 ? 148 : 168;
  lines.forEach((line, index) => {
    ctx.fillText(line, 64, nameY + index * 46);
  });

  ctx.fillStyle = "#f0d7a4";
  ctx.font = "500 28px Outfit, sans-serif";
  ctx.fillText(copy.paint, 64, nameY + (lines.length > 1 ? 46 * lines.length : 46));
}

function wrapName(name: string): string[] {
  if (name.length <= 28) return [name];
  const split = name.lastIndexOf(" ", 28);
  if (split < 8) return [name];
  return [name.slice(0, split), name.slice(split + 1)];
}

function drawVehicle(ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, vehicle: Vehicle) {
  const maxW = CARD_W * (vehicle.id === "moped" ? 0.74 : 0.94);
  const maxH = 580;
  const scale = Math.min(maxW / art.width, maxH / art.height);
  const dw = art.width * scale;
  const dh = art.height * scale;
  const dx = (CARD_W - dw) / 2;
  const dy = 248 + (maxH - dh) * 0.55;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(CARD_W / 2, dy + dh * 0.92, dw * 0.36, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.drawImage(art, dx, dy, dw, dh);
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  copy: NonNullable<ReturnType<typeof cardCopy>>,
  tagRows: TagRow[],
  panelH: number,
  cardH: number,
) {
  const x = 48;
  const y = 1008;
  const w = CARD_W - 96;
  roundRect(ctx, x, y, w, panelH, 28);
  ctx.fillStyle = "rgba(26,20,15,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#5a4324";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 28px Outfit, sans-serif";
  ctx.fillText(copy.mileage, x + 32, y + 58);

  ctx.fillStyle = copy.serviceDue ? "#e07a2f" : "#f0d7a4";
  ctx.font = "500 26px Outfit, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`Next: ${copy.nextService}`, x + w - 32, y + 58);
  ctx.textAlign = "left";

  let tagY = y + 92;
  ctx.font = "500 22px Outfit, sans-serif";
  for (const row of tagRows) {
    let tagX = x + 32;
    for (const tag of row.tags) {
      roundRect(ctx, tagX, tagY, tag.width, 40, 20);
      ctx.fillStyle = "rgba(224,177,90,0.12)";
      ctx.fill();
      ctx.strokeStyle = "rgba(224,177,90,0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#f6f3ee";
      ctx.fillText(tag.text, tagX + 16, tagY + 27);
      tagX += tag.width + 12;
    }
    tagY += row.height;
  }

  ctx.fillStyle = "#c9c0b2";
  ctx.font = "500 22px Outfit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Shared from Axlehouse", CARD_W / 2, cardH - 46);
  ctx.textAlign = "left";
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}
