import { bakeLook, boundsOf, cutoutFrom } from "@/lib/cutout";
import type { BuildSnapshot } from "@/lib/build-share";
import { cardCopy, vehicleById } from "@/lib/build-share";
import { vehiclePhoto, type Mods, type Vehicle } from "@/lib/fleet";

const CUTOUTS: Record<string, string> = {
  tacoma: "/cards/tacoma-cut.png",
  "4runner": "/cards/4runner-cut.png",
};

const CARD_W = 1080;
const CARD_H = 1350;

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

export async function renderBuildCard(snapshot: BuildSnapshot): Promise<HTMLCanvasElement> {
  const vehicle = vehicleById(snapshot.vehicleId);
  const copy = cardCopy(snapshot);
  if (!vehicle || !copy) throw new Error("Unknown build");

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const [, art] = await Promise.all([document.fonts.ready, prepareVehicleArt(vehicle, snapshot.mods)]);

  drawStudio(ctx);
  drawHeader(ctx, copy);
  drawVehicle(ctx, art, vehicle);
  drawPanel(ctx, copy);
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

function drawStudio(ctx: CanvasRenderingContext2D) {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, "#0b1a28");
  bg.addColorStop(0.46, "#071018");
  bg.addColorStop(1, "#050b12");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const glow = ctx.createRadialGradient(CARD_W / 2, CARD_H * 0.4, 40, CARD_W / 2, CARD_H * 0.4, 460);
  glow.addColorStop(0, "rgba(34,211,238,0.18)");
  glow.addColorStop(1, "rgba(34,211,238,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

function drawHeader(ctx: CanvasRenderingContext2D, copy: NonNullable<ReturnType<typeof cardCopy>>) {
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#67e8f9";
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

  ctx.fillStyle = "#a5f3fc";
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

function drawPanel(ctx: CanvasRenderingContext2D, copy: NonNullable<ReturnType<typeof cardCopy>>) {
  const x = 48;
  const y = 1008;
  const w = CARD_W - 96;
  const h = 228;
  roundRect(ctx, x, y, w, h, 28);
  ctx.fillStyle = "rgba(13,28,40,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#1d3b4a";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "500 28px Outfit, sans-serif";
  ctx.fillText(copy.mileage, x + 32, y + 58);

  ctx.fillStyle = copy.serviceDue ? "#fb923c" : "#a5f3fc";
  ctx.font = "500 26px Outfit, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`Next: ${copy.nextService}`, x + w - 32, y + 58);
  ctx.textAlign = "left";

  let tagX = x + 32;
  let tagY = y + 92;
  ctx.font = "500 22px Outfit, sans-serif";
  for (const tag of copy.tags) {
    const width = ctx.measureText(tag).width + 32;
    if (tagX + width > x + w - 32) {
      tagX = x + 32;
      tagY += 52;
    }
    if (tagY > y + h - 52) break;
    roundRect(ctx, tagX, tagY, width, 40, 20);
    ctx.fillStyle = "rgba(34,211,238,0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(103,232,249,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ecfeff";
    ctx.fillText(tag, tagX + 16, tagY + 27);
    tagX += width + 12;
  }

  ctx.fillStyle = "#8aa0b2";
  ctx.font = "500 22px Outfit, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Shared from Axlehouse", CARD_W / 2, 1304);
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
