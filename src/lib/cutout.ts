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

/** Copy the cutout. Paint, glass, and wheel color are never changed. */
export function bakeLook(source: HTMLCanvasElement, _box?: BBox, _mods?: unknown, _vehicleId?: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  return canvas;
}
