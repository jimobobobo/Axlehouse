import type { Mods, PaintId, WheelId } from "@/lib/fleet";
import { PAINTS, WHEELS } from "@/lib/fleet";

export type BBox = { x: number; y: number; w: number; h: number };

type KeyColor = { r: number; g: number; b: number };

function sampleKey(d: Uint8ClampedArray, w: number, h: number): KeyColor {
  const pts = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
    [Math.floor(w / 2), 4],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  for (const [x, y] of pts) {
    const i = (y * w + x) * 4;
    r += d[i] ?? 0;
    g += d[i + 1] ?? 0;
    b += d[i + 2] ?? 0;
  }
  return { r: r / pts.length, g: g / pts.length, b: b / pts.length };
}

function dist(r: number, g: number, b: number, key: KeyColor): number {
  return Math.hypot(r - key.r, g - key.g, b - key.b);
}

function isMagenta(r: number, g: number, b: number, key: KeyColor): boolean {
  if (dist(r, g, b, key) < 78) return true;
  const magenta = r > 90 && b > 80 && g < 90 && r - g > 28 && b - g > 24 && Math.abs(r - b) < 120;
  const shadow = r > 48 && b > 42 && g < 48 && r - g > 18 && b - g > 16 && Math.abs(r - b) < 90;
  return magenta || shadow;
}

function isWindowSpill(r: number, g: number, b: number): boolean {
  const purple = r > g + 6 && b > g + 6 && Math.abs(r - b) < 80;
  const dusty = r > 70 && b > 70 && g < 140 && (r + b) / 2 - g > 8 && Math.abs(r - b) < 70;
  return purple || dusty;
}

function cornersTransparent(d: Uint8ClampedArray, w: number, h: number): boolean {
  const pts = [3, (w - 4) * 4, ((h - 1) * w + 3) * 4, ((h - 1) * w + (w - 4)) * 4];
  return pts.every((i) => (d[i + 3] ?? 255) < 12);
}

export function cutoutFrom(img: HTMLImageElement, opts?: { windows?: boolean }): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const w = canvas.width;
  const h = canvas.height;

  if (cornersTransparent(d, w, h)) return canvas;

  const key = sampleKey(d, w, h);
  const near = new Uint8Array(w * h);
  for (let p = 0, i = 0; p < near.length; p++, i += 4) {
    near[p] = isMagenta(d[i] ?? 0, d[i + 1] ?? 0, d[i + 2] ?? 0, key) ? 1 : 0;
  }

  const outside = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (outside[p] || !near[p]) return;
    outside[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p - x) / w;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  const glass = new Uint8Array(w * h);
  for (let p = 0, i = 0; p < near.length; p++, i += 4) {
    if (outside[p]) continue;
    const r = d[i] ?? 0;
    const g = d[i + 1] ?? 0;
    const b = d[i + 2] ?? 0;
    if (near[p] || isWindowSpill(r, g, b) || dist(r, g, b, key) < 110) glass[p] = 1;
  }

  const windows = opts?.windows ?? true;
  if (!windows) {
    for (let p = 0; p < glass.length; p++) {
      if (glass[p]) outside[p] = 1;
    }
  }
  const grown = windows ? glass.slice() : new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (glass[p] || outside[p]) continue;
      const i = p * 4;
      const r = d[i] ?? 0;
      const g = d[i + 1] ?? 0;
      const b = d[i + 2] ?? 0;
      if (!isWindowSpill(r, g, b) && dist(r, g, b, key) >= 130) continue;
      if (glass[p - 1] || glass[p + 1] || glass[p - w] || glass[p + w]) grown[p] = 1;
    }
  }

  for (let p = 0, i = 0; p < near.length; p++, i += 4) {
    if (outside[p] || grown[p]) continue;
    const r = d[i] ?? 0;
    const g = d[i + 1] ?? 0;
    const b = d[i + 2] ?? 0;
    if (dist(r, g, b, key) >= 100 && !isMagenta(r, g, b, key)) continue;
    const y = Math.floor(p / w);
    if (windows && y > h * 0.12 && y < h * 0.58) grown[p] = 1;
    else outside[p] = 1;
  }

  const choked = outside.slice();
  for (let pass = 0; pass < 2; pass++) {
    const source = choked.slice();
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (source[p] || grown[p]) continue;
        if (!(source[p - 1] || source[p + 1] || source[p - w] || source[p + w])) continue;
        const i = p * 4;
        const r = d[i] ?? 0;
        const g = d[i + 1] ?? 0;
        const b = d[i + 2] ?? 0;
        if (dist(r, g, b, key) < 168 || isWindowSpill(r, g, b) || (r > g + 4 && b > g + 4)) choked[p] = 1;
      }
    }
  }

  for (let p = 0, i = 0; p < near.length; p++, i += 4) {
    if (outside[p] || choked[p]) {
      d[i + 3] = 0;
      continue;
    }
    const r = d[i] ?? 0;
    const g = d[i + 1] ?? 0;
    const b = d[i + 2] ?? 0;
    if (grown[p]) {
      const lum = (r + g + b) / 3;
      d[i] = 10 + lum * 0.05;
      d[i + 1] = 14 + lum * 0.06;
      d[i + 2] = 22 + lum * 0.08;
      d[i + 3] = 128;
      continue;
    }
    const x = p % w;
    const y = (p - x) / w;
    const edge =
      (x > 0 && (outside[p - 1] || choked[p - 1])) ||
      (x < w - 1 && (outside[p + 1] || choked[p + 1])) ||
      (y > 0 && (outside[p - w] || choked[p - w])) ||
      (y < h - 1 && (outside[p + w] || choked[p + w]));
    if (edge && (r > g + 6 || b > g + 6)) {
      d[i] = Math.min(r, g + 4);
      d[i + 2] = Math.min(b, g + 4);
      d[i + 3] = 200;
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
  const scale = Math.min(1.85, Math.max(0.16, lum / plum));
  const nr = pr * scale;
  const ng = pg * scale;
  const nb = pb * scale;
  return [r * (1 - mix) + nr * mix, g * (1 - mix) + ng * mix, b * (1 - mix) + nb * mix];
}

function isGlassPixel(a: number, lum: number): boolean {
  return a > 36 && a < 170 && lum < 110;
}

export function bakeLook(source: HTMLCanvasElement, box: BBox, mods: Mods): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  const paint = paintHex(mods.paint);
  const wheel = wheelHex(mods.wheels);
  if (!paint && !wheel && mods.tint === 0) return canvas;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  const [pr, pg, pb] = paint ? hexRgb(paint) : [0, 0, 0];
  const [wr, wg, wb] = wheel ? hexRgb(wheel) : [0, 0, 0];
  const wheelTop = box.y + box.h * 0.72;
  for (let y = box.y; y <= box.y + box.h; y++) {
    for (let x = box.x; x <= box.x + box.w; x++) {
      const i = (y * canvas.width + x) * 4;
      const a = d[i + 3] ?? 0;
      if (a < 24) continue;
      let r = d[i] ?? 0;
      let g = d[i + 1] ?? 0;
      let b = d[i + 2] ?? 0;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const glass = isGlassPixel(a, lum);
      const inWheel = !glass && y > wheelTop && lum < 155;
      if (glass) {
        if (mods.tint > 0) {
          const k = 1 - mods.tint * 0.7;
          r *= k;
          g *= k;
          b *= k;
          d[i + 3] = Math.max(70, a * (1 - mods.tint * 0.35));
        }
      } else if (inWheel && wheel) {
        const next = recolor(r, g, b, wr, wg, wb, 0.78);
        r = next[0];
        g = next[1];
        b = next[2];
      } else if (!inWheel && paint && lum > 12 && lum < 252) {
        const next = recolor(r, g, b, pr, pg, pb, 0.94);
        r = next[0];
        g = next[1];
        b = next[2];
      }
      d[i] = Math.max(0, Math.min(255, r));
      d[i + 1] = Math.max(0, Math.min(255, g));
      d[i + 2] = Math.max(0, Math.min(255, b));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
