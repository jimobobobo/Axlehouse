import { useEffect, useRef } from "react";
import type { Mods, Vehicle } from "@/lib/fleet";
import { fitFor } from "@/lib/fleet";
import { bakeLook, boundsOf, cutoutFrom, type BBox } from "@/lib/cutout";
import type { WeatherKind, WeatherNow } from "@/lib/weather";

type Drop = { x: number; y: number; v: number; len: number; drift: number; w: number };

function seedDrops(kind: WeatherKind, count: number): Drop[] {
  const drops: Drop[] = [];
  for (let i = 0; i < count; i++) {
    drops.push({
      x: Math.random(),
      y: Math.random(),
      v: kind === "snow" ? 0.08 + Math.random() * 0.12 : 0.35 + Math.random() * 0.55,
      len: kind === "snow" ? 2 + Math.random() * 3 : kind === "ice" ? 7 + Math.random() * 10 : 12 + Math.random() * 16,
      drift: (Math.random() - 0.3) * (kind === "snow" ? 0.15 : 0.05),
      w: 0.6 + Math.random() * 1.2,
    });
  }
  return drops;
}

function sceneFor(vehicle: Vehicle): string {
  return vehicle.scene === "street" ? "/scenes/bg-sports.jpg" : "/scenes/bg-overland.jpg";
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let dw = w;
  let dh = h;
  let dx = 0;
  let dy = 0;
  if (ir > cr) {
    dh = h;
    dw = h * ir;
    dx = (w - dw) / 2;
  } else {
    dw = w;
    dh = w / ir;
    dy = (h - dh) * 0.42;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function weatherGrade(ctx: CanvasRenderingContext2D, w: number, h: number, weather: WeatherNow) {
  if (!weather.live) return;
  const kind = weather.kind;
  if (kind === "night") {
    ctx.fillStyle = "rgba(6, 10, 22, 0.42)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "rain" || kind === "storm") {
    ctx.fillStyle = "rgba(12, 18, 28, 0.34)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "snow" || kind === "ice") {
    ctx.fillStyle = "rgba(186, 206, 220, 0.18)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "fog") {
    ctx.fillStyle = "rgba(210, 214, 216, 0.28)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "cloud") {
    ctx.fillStyle = "rgba(20, 16, 18, 0.12)";
    ctx.fillRect(0, 0, w, h);
  }
}

function precip(ctx: CanvasRenderingContext2D, w: number, h: number, kind: WeatherKind, drops: Drop[], dt: number, near: boolean) {
  if (kind !== "ice" && kind !== "snow" && kind !== "rain" && kind !== "storm") return;
  ctx.strokeStyle = kind === "snow" ? "rgba(255,255,255,0.85)" : kind === "ice" ? "rgba(226,240,246,0.75)" : "rgba(190,210,220,0.55)";
  ctx.fillStyle = ctx.strokeStyle;
  for (const drop of drops) {
    if (near ? drop.w < 1 : drop.w >= 1) continue;
    drop.y += drop.v * dt;
    drop.x += drop.drift * dt;
    if (drop.y > 1.05) {
      drop.y = -0.05;
      drop.x = Math.random();
    }
    if (drop.x < -0.05) drop.x = 1;
    if (drop.x > 1.05) drop.x = 0;
    const x = drop.x * w;
    const y = drop.y * h;
    if (kind === "snow") {
      ctx.beginPath();
      ctx.arc(x, y, drop.len * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = drop.w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + drop.drift * 80, y + drop.len);
      ctx.stroke();
    }
  }
}

function drawBolts(
  ctx: CanvasRenderingContext2D,
  vehicle: Vehicle,
  mods: Mods,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const fit = fitFor(vehicle.id);
  const along = (line: { x0: number; y0: number; x1: number; y1: number }, extraDeg: number, draw: (len: number) => void) => {
    const x0 = dx + dw * line.x0;
    const y0 = dy + dh * line.y0;
    const x1 = dx + dw * line.x1;
    const y1 = dy + dh * line.y1;
    ctx.save();
    ctx.translate((x0 + x1) / 2, (y0 + y1) / 2);
    ctx.rotate(Math.atan2(y1 - y0, x1 - x0) + (extraDeg * Math.PI) / 180);
    draw(Math.hypot(x1 - x0, y1 - y0));
    ctx.restore();
  };

  ctx.fillStyle = mods.lights ? "rgba(255, 214, 150, 0.7)" : "rgba(255, 226, 186, 0.22)";
  ctx.beginPath();
  ctx.ellipse(dx + dw * fit.lamp.x, dy + dh * fit.lamp.y, dw * 0.045, dh * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mods.lights) {
    const bx = dx + dw * fit.bar.x;
    const by = dy + dh * fit.bar.y;
    ctx.fillStyle = "#141414";
    ctx.fillRect(bx, by, dw * 0.28, Math.max(4, dh * 0.02));
    const glow = ctx.createLinearGradient(bx, by, bx + dw * 0.28, by);
    glow.addColorStop(0, "rgba(255,220,160,0)");
    glow.addColorStop(0.5, "rgba(255,236,200,0.95)");
    glow.addColorStop(1, "rgba(255,220,160,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(bx, by - dh * 0.012, dw * 0.28, Math.max(3, dh * 0.012));
  }

  if (mods.rack) {
    along(fit.roof, 0, (len) => {
      ctx.strokeStyle = "#1a1e1c";
      ctx.fillStyle = "#1a1e1c";
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(3, dh * 0.012);
      if (vehicle.id === "elantra") {
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.lineTo(len / 2, -dh * 0.06);
        ctx.lineTo(len / 2, 0);
        ctx.fill();
        return;
      }
      const rise = mods.rackKind === "basket" ? -dh * 0.055 : -dh * 0.02;
      ctx.strokeRect(-len / 2, rise, len, -rise);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo((i * len) / 4, rise);
        ctx.lineTo((i * len) / 4, 0);
        ctx.stroke();
      }
    });
  }

  if (mods.awning && vehicle.id !== "elantra") {
    along(fit.roof, 0, (len) => {
      ctx.fillStyle = "rgba(186, 154, 104, 0.9)";
      ctx.beginPath();
      ctx.moveTo(-len * 0.35, -dh * 0.02);
      ctx.lineTo(-len * 0.15, -dh * 0.14);
      ctx.lineTo(len * 0.45, -dh * 0.12);
      ctx.lineTo(len * 0.35, -dh * 0.02);
      ctx.fill();
    });
  }

  if (mods.bed && vehicle.id === "tacoma") {
    ctx.strokeStyle = "#c5c8c2";
    ctx.lineWidth = Math.max(3, dh * 0.012);
    const x = dx + dw * 0.9;
    const y = dy + dh * 0.4;
    ctx.strokeRect(x, y, dw * 0.1, dh * 0.16);
  }

  if (!mods.armor) return;

  if (vehicle.id === "mower" || vehicle.id === "moped") {
    along(fit.rocker, 0, (len) => {
      ctx.strokeStyle = "#1c201c";
      ctx.lineWidth = Math.max(4, dh * 0.02);
      ctx.strokeRect(-len / 2, 0, len, dh * 0.08);
    });
    return;
  }

  along(fit.rocker, mods.sliderAngle, (len) => {
    const drop = vehicle.id === "4runner" ? dh * 0.016 : dh * 0.045;
    const tube = Math.max(6, dh * 0.03);
    ctx.strokeStyle = "#101412";
    ctx.fillStyle = "#101412";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2.5, dh * 0.012);
    for (const x of [-len * 0.34, -len * 0.02, len * 0.3]) {
      ctx.beginPath();
      ctx.moveTo(x, -dh * 0.012);
      ctx.lineTo(x, drop);
      ctx.stroke();
    }
    if (mods.sliderStyle === "step" || mods.sliderStyle === "plate" || vehicle.id === "elantra") {
      const h = mods.sliderStyle === "step" ? dh * 0.048 : dh * 0.032;
      ctx.fillRect(-len / 2, drop - h / 2, len, h);
      ctx.fillStyle = "#9aa094";
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc((i * len) / 8, drop, Math.max(1.5, dh * 0.006), 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    ctx.strokeStyle = "#0c0e0d";
    ctx.lineWidth = tube;
    ctx.beginPath();
    ctx.moveTo(-len / 2, drop);
    ctx.lineTo(len / 2, drop);
    ctx.stroke();
    ctx.strokeStyle = "rgba(198, 204, 196, 0.72)";
    ctx.lineWidth = Math.max(1.6, tube * 0.28);
    ctx.beginPath();
    ctx.moveTo(-len / 2 + tube * 0.2, drop - tube * 0.22);
    ctx.lineTo(len / 2 - tube * 0.2, drop - tube * 0.22);
    ctx.stroke();
    if (mods.sliderStyle === "kickout") {
      ctx.strokeStyle = "#0c0e0d";
      ctx.lineWidth = tube;
      ctx.beginPath();
      ctx.moveTo(len * 0.22, drop);
      ctx.lineTo(len * 0.55, drop + dh * 0.055);
      ctx.stroke();
    }
  });
}

export function GarageStage({
  vehicle,
  mods,
  weather,
  showVehicle = true,
}: {
  vehicle: Vehicle;
  mods: Mods;
  weather: WeatherNow;
  showVehicle?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let alive = true;
    let cutout: HTMLCanvasElement | null = null;
    let box: BBox | null = null;
    let styled: HTMLCanvasElement | null = null;
    let styleKey = "";
    let backdrop: HTMLImageElement | null = null;
    const drops = seedDrops(weather.kind, weather.kind === "snow" ? 70 : 110);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    const liveWeather = weather.live;

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      cutout = cutoutFrom(img);
      box = boundsOf(cutout);
    };
    img.src = vehicle.image;

    const bg = new Image();
    bg.onload = () => {
      if (!alive) return;
      backdrop = bg;
    };
    bg.src = sceneFor(vehicle);

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.fillStyle = "#120c0c";
      ctx.fillRect(0, 0, w, h);
      if (backdrop) drawCover(ctx, backdrop, w, h);
      weatherGrade(ctx, w, h, weather);
      if (liveWeather) precip(ctx, w, h, weather.kind, drops, dt * 60, false);

      if (showVehicle && cutout && box) {
        const key = JSON.stringify(mods);
        if (!styled || key !== styleKey) {
          styled = bakeLook(cutout, box, mods);
          styleKey = key;
        }
        const wide = w / h > 1.15;
        const maxW = w * (wide ? 0.92 : 1.08);
        const maxH = h * (wide ? 0.78 : 0.82);
        const scale = Math.min(maxW / box.w, maxH / box.h);
        const dw = box.w * scale;
        const dh = box.h * scale;
        const dx = (w - dw) / 2;
        const lift = mods.stance === "lifted" ? -h * 0.03 : mods.stance === "slammed" ? h * 0.018 : 0;
        const ground = h * (wide ? 0.9 : 0.9);
        const dy = ground - dh + lift;

        ctx.save();
        ctx.fillStyle = "rgba(8, 6, 5, 0.28)";
        ctx.beginPath();
        ctx.ellipse(dx + dw * 0.5, ground + h * 0.006, dw * 0.4, h * 0.018, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        if (liveWeather && (weather.kind === "ice" || weather.kind === "snow" || weather.kind === "fog")) {
          ctx.filter = "saturate(0.86) brightness(1.04)";
        } else if (liveWeather && (weather.kind === "night" || weather.kind === "storm")) {
          ctx.filter = "saturate(0.9) brightness(0.92)";
        }
        ctx.drawImage(styled, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
        ctx.filter = "none";
        ctx.restore();
        drawBolts(ctx, vehicle, mods, dx, dy, dw, dh);
      }

      if (liveWeather) precip(ctx, w, h, weather.kind, drops, dt * 60, true);

      const topFade = ctx.createLinearGradient(0, 0, 0, h * 0.18);
      topFade.addColorStop(0, "rgba(8, 6, 8, 0.28)");
      topFade.addColorStop(1, "rgba(8, 6, 8, 0)");
      ctx.fillStyle = topFade;
      ctx.fillRect(0, 0, w, h * 0.18);

      const bottomFade = ctx.createLinearGradient(0, h * 0.72, 0, h);
      bottomFade.addColorStop(0, "rgba(6, 4, 6, 0)");
      bottomFade.addColorStop(1, "rgba(4, 3, 4, 0.55)");
      ctx.fillStyle = bottomFade;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      const painted = Boolean(backdrop && (!showVehicle || (cutout && box)));
      if (!reduce || !painted) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [vehicle, mods, weather, showVehicle]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
