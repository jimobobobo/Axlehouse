import type { Mods, PaintId, WheelId } from "@/lib/fleet";
import { PAINTS, WHEELS } from "@/lib/fleet";

export type BBox = { x: number; y: number; w: number; h: number };

function isKey(r: number, g: number, b: number): boolean {
  const pure = r > 165 && b > 165 && g < 120 && r - g > 45 && b - g > 45 && Math.abs(r - b) < 110;
  const shadow = r > 60 && b > 60 && g < 55 && r - g > 25 && b - g > 25 && Math.abs(r - b) < 80;
  const hot = r > 200 && b > 130 && g < 90 && r - g > 90 && b - g > 70;
  return pure || shadow || hot;
}

function alreadyCutOut(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 16) {
    if ((data[i] ?? 255) < 250) return true;
  }
  return false;
}

export function cutoutFrom(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  if (alreadyCutOut(d)) return canvas;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] ?? 0;
    const g = d[i + 1] ?? 0;
    const b = d[i + 2] ?? 0;
    if (isKey(r, g, b)) {
      d[i + 3] = 0;
      continue;
    }
    const spill = Math.min(r, b) - g;
    if (spill > 28 && g < 150 && Math.abs(r - b) < 100) {
      const t = Math.min(1, (spill - 28) / 80);
      d[i + 3] = Math.round((d[i + 3] ?? 255) * (1 - t));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function boundsOf(canvas: HTMLCanvasElement): BBox {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { x: 0, y: 0, w: canvas.width, h: canvas.height };
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3] ?? 0;
      if (a < 28) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX <= minX || maxY <= minY) return { x: 0, y: 0, w: width, h: height };
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

function hexRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function paintHex(id: PaintId): string | null {
  return PAINTS.find((p) => p.id === id)?.hex ?? null;
}

function wheelHex(id: WheelId): string | null {
  return WHEELS.find((w) => w.id === id)?.hex ?? null;
}

function recolor(r: number, g: number, b: number, pr: number, pg: number, pb: number, mix: number): [number, number, number] {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const plum = Math.max(18, 0.2126 * pr + 0.7152 * pg + 0.0722 * pb);
  const scale = Math.min(1.7, Math.max(0.18, lum / plum));
  const nr = pr * scale;
  const ng = pg * scale;
  const nb = pb * scale;
  return [r * (1 - mix) + nr * mix, g * (1 - mix) + ng * mix, b * (1 - mix) + nb * mix];
}

export function bakeLook(source: HTMLCanvasElement, box: BBox, mods: Mods, vehicleId?: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  const paint = paintHex(mods.paint);
  // The Tacoma build photo already has black wheels. Recoloring them would alter the approved shot.
  const wheel = vehicleId === "tacoma" && mods.wheels === "black" ? null : wheelHex(mods.wheels);
  if (!paint && !wheel && mods.tint === 0) return canvas;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const [pr, pg, pb] = paint ? hexRgb(paint) : [0, 0, 0];
  const [wr, wg, wb] = wheel ? hexRgb(wheel) : [0, 0, 0];
  const wheelTop = box.y + box.h * 0.74;
  const cx = box.x + box.w * 0.5;
  const cy = box.y + box.h * 0.36;
  const rx = box.w * 0.34;
  const ry = box.h * 0.2;
  for (let y = box.y; y <= box.y + box.h; y++) {
    for (let x = box.x; x <= box.x + box.w; x++) {
      const i = (y * canvas.width + x) * 4;
      const a = d[i + 3] ?? 0;
      if (a < 24) continue;
      let r = d[i] ?? 0;
      let g = d[i + 1] ?? 0;
      let b = d[i + 2] ?? 0;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const inWheel = y > wheelTop && lum < 150;
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const inGlass = dx * dx + dy * dy < 1 && lum > 30 && lum < 210;
      if (inWheel && wheel) {
        const next = recolor(r, g, b, wr, wg, wb, 0.72);
        r = next[0];
        g = next[1];
        b = next[2];
      } else if (!inWheel && !inGlass && paint && lum > 22 && lum < 220) {
        const next = recolor(r, g, b, pr, pg, pb, 0.8);
        r = next[0];
        g = next[1];
        b = next[2];
      }
      if (inGlass && mods.tint > 0) {
        const k = 1 - mods.tint * 0.82;
        r *= k;
        g *= k;
        b *= k;
      }
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
