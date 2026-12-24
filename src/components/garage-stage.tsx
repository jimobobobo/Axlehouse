import { useEffect, useRef } from "react";
import type { Mods, Vehicle } from "@/lib/fleet";
import { fitFor, hasGlass, lotFor } from "@/lib/fleet";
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

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

function grade(ctx: CanvasRenderingContext2D, w: number, h: number, weather: WeatherNow) {
  const kind = weather.kind;
  if (kind === "ice" || kind === "snow") {
    ctx.fillStyle = "rgba(150, 186, 214, 0.1)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "rain" || kind === "storm") {
    ctx.fillStyle = "rgba(8, 12, 20, 0.16)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "fog") {
    ctx.fillStyle = "rgba(180, 190, 196, 0.14)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "night" || !weather.isDay) {
    ctx.fillStyle = "rgba(4, 6, 12, 0.18)";
    ctx.fillRect(0, 0, w, h);
  } else if (kind === "clear") {
    ctx.fillStyle = "rgba(255, 168, 72, 0.08)";
    ctx.fillRect(0, 0, w, h);
  }

  const key = ctx.createRadialGradient(w * 0.18, h * 0.12, 8, w * 0.18, h * 0.12, w * 0.42);
  key.addColorStop(0, kind === "ice" || kind === "snow" ? "rgba(210, 230, 255, 0.28)" : "rgba(255, 176, 72, 0.28)");
  key.addColorStop(1, "rgba(255, 176, 72, 0)");
  ctx.fillStyle = key;
  ctx.fillRect(0, 0, w, h);

  const rim = ctx.createRadialGradient(w * 0.86, h * 0.22, 6, w * 0.86, h * 0.22, w * 0.34);
  rim.addColorStop(0, "rgba(64, 196, 255, 0.18)");
  rim.addColorStop(1, "rgba(64, 196, 255, 0)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, w, h);
}

function precip(ctx: CanvasRenderingContext2D, w: number, h: number, kind: WeatherKind, drops: Drop[], dt: number, near: boolean) {
  if (kind !== "ice" && kind !== "snow" && kind !== "rain" && kind !== "storm") return;
  ctx.strokeStyle = kind === "snow" ? "rgba(255,255,255,0.7)" : kind === "ice" ? "rgba(226,240,246,0.42)" : "rgba(190,210,220,0.32)";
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

  if (mods.lights) {
    ctx.fillStyle = "rgba(255, 214, 150, 0.7)";
    ctx.beginPath();
    ctx.ellipse(dx + dw * fit.lamp.x, dy + dh * fit.lamp.y, dw * 0.045, dh * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();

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
    const drop = dh * 0.045;
    ctx.strokeStyle = "#141816";
    ctx.fillStyle = "#141816";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, dh * 0.01);
    for (const x of [-len * 0.32, len * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, drop);
      ctx.stroke();
    }
    if (mods.sliderStyle === "step" || mods.sliderStyle === "plate" || vehicle.id === "elantra") {
      const h = mods.sliderStyle === "step" ? dh * 0.04 : dh * 0.028;
      ctx.fillRect(-len / 2, drop - h / 2, len, h);
      ctx.fillStyle = "#8d9288";
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc((i * len) / 8, drop, Math.max(1.5, dh * 0.006), 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    ctx.lineWidth = Math.max(4, dh * 0.018);
    ctx.beginPath();
    ctx.moveTo(-len / 2, drop);
    ctx.lineTo(len / 2, drop);
    ctx.stroke();
    if (mods.sliderStyle === "kickout") {
      ctx.beginPath();
      ctx.moveTo(len * 0.22, drop);
      ctx.lineTo(len * 0.55, drop + dh * 0.05);
      ctx.stroke();
    }
  });
}

export function GarageStage({
  vehicle,
  mods,
  weather,
  docked = false,
  hero = false,
}: {
  vehicle: Vehicle;
  mods: Mods;
  weather: WeatherNow;
  docked?: boolean;
  hero?: boolean;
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
    let lot: HTMLImageElement | null = null;
    const drops = seedDrops(weather.kind, weather.kind === "snow" ? 46 : 64);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      cutout = cutoutFrom(img, { windows: hasGlass(vehicle.id) });
      box = boundsOf(cutout);
    };
    img.src = vehicle.image;

    const bg = new Image();
    bg.onload = () => {
      if (!alive) return;
      lot = bg;
    };
    bg.src = lotFor(vehicle.scene);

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

      ctx.fillStyle = "#07080c";
      ctx.fillRect(0, 0, w, h);
      if (lot) drawCover(ctx, lot, w, h);
      if (!hero) grade(ctx, w, h, weather);
      else if (weather.live) grade(ctx, w, h, weather);
      precip(ctx, w, h, weather.kind, drops, dt * 60, false);

      if (cutout && box) {
        const key = JSON.stringify(mods);
        if (!styled || key !== styleKey) {
          styled = bakeLook(cutout, box, mods);
          styleKey = key;
        }
        const studio = vehicle.scene === "street" || vehicle.scene === "corner";
        const compact = !hero && rect.width < 760;
        const panel = !hero && docked && !compact ? Math.min(28 * 16 * dpr, w * 0.92) : 0;
        const stageW = Math.max(1, w - panel);
        const maxW = hero ? w * 0.9 : compact ? w * 0.96 : stageW * (docked ? 0.78 : studio ? 0.7 : 0.74);
        const maxH = hero ? h * 0.78 : h * (compact ? (docked ? 0.28 : 0.42) : docked ? 0.5 : studio ? 0.52 : 0.56);
        const scale = Math.min(maxW / box.w, maxH / box.h);
        const dw = box.w * scale;
        const dh = box.h * scale;
        const dx = hero || compact ? (w - dw) / 2 : (stageW - dw) / 2 + (docked ? 0 : w * 0.03);
        const lift = mods.stance === "lifted" ? -h * 0.035 : mods.stance === "slammed" ? h * 0.02 : 0;
        const ground = hero ? h * 0.9 : h * (compact ? (docked ? 0.4 : 0.68) : studio ? 0.8 : 0.84);
        const dy = ground - dh + lift;

        ctx.save();
        const cx = dx + dw / 2;
        const shade = ctx.createRadialGradient(cx, ground + h * 0.008, dw * 0.1, cx, ground + h * 0.008, dw * 0.42);
        shade.addColorStop(0, studio ? "rgba(0,0,0,0.42)" : "rgba(28,16,8,0.28)");
        shade.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.ellipse(cx, ground + h * 0.006, dw * 0.34, h * (compact ? 0.016 : 0.03), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (hero || !compact) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, ground - h * 0.01, w, h);
          ctx.clip();
          ctx.translate(0, ground);
          ctx.scale(1, studio ? -0.34 : -0.18);
          ctx.translate(0, -ground);
          ctx.globalAlpha = studio ? 0.42 : 0.14;
          ctx.drawImage(styled, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
          ctx.restore();
        }

        ctx.save();
        if (weather.kind === "ice" || weather.kind === "snow" || weather.kind === "fog") {
          ctx.filter = "saturate(0.86) brightness(1.04) contrast(1.08)";
        } else if (weather.kind === "night" || weather.kind === "storm" || weather.kind === "rain") {
          ctx.filter = "saturate(1.05) brightness(0.96) contrast(1.12)";
        } else {
          ctx.filter = "contrast(1.1) saturate(1.06)";
        }
        ctx.drawImage(styled, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
        ctx.filter = "none";
        ctx.restore();
        drawBolts(ctx, vehicle, mods, dx, dy, dw, dh);
      }

      precip(ctx, w, h, weather.kind, drops, dt * 60, true);

      const vig = ctx.createRadialGradient(w / 2, h * 0.48, h * 0.22, w / 2, h * 0.52, h * 0.86);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.38)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!reduce || !cutout || !lot) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [vehicle, mods, weather, docked, hero]);

  return (
    <div className={"relative h-full overflow-hidden bg-black " + (hero ? "" : "min-h-[22rem]")}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
