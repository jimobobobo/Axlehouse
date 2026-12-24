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

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, weather: WeatherNow, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const kind = weather.kind;
  if (kind === "ice") {
    g.addColorStop(0, "#8e9aa3");
    g.addColorStop(0.45, "#c5d0d6");
    g.addColorStop(0.72, "#d5dde2");
  } else if (kind === "snow") {
    g.addColorStop(0, "#8fa4b6");
    g.addColorStop(0.6, "#d5e0e8");
    g.addColorStop(1, "#e7eef2");
  } else if (kind === "rain" || kind === "storm") {
    g.addColorStop(0, "#2c3842");
    g.addColorStop(0.7, "#4d5c66");
    g.addColorStop(1, "#6a767c");
  } else if (kind === "fog") {
    g.addColorStop(0, "#b7c0c4");
    g.addColorStop(1, "#d5dbd8");
  } else if (kind === "night") {
    g.addColorStop(0, "#121820");
    g.addColorStop(0.7, "#24303a");
    g.addColorStop(1, "#3a4650");
  } else if (kind === "clear" && weather.isDay) {
    g.addColorStop(0, "#7ea4c4");
    g.addColorStop(0.55, "#d7c7a4");
    g.addColorStop(1, "#e6d3ae");
  } else {
    g.addColorStop(0, "#8ea0ae");
    g.addColorStop(1, "#c9d0d4");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (kind === "clear" || kind === "ice" || kind === "cloud") {
    const sunX = w * 0.18;
    const sunY = h * (kind === "ice" ? 0.28 : 0.22);
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.22);
    glow.addColorStop(0, kind === "ice" ? "rgba(255,244,220,0.9)" : "rgba(255,236,190,0.85)");
    glow.addColorStop(1, "rgba(255,236,190,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === "night") {
    ctx.fillStyle = "rgba(232, 228, 214, 0.85)";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.18, Math.max(6, w * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }

  const cloudAlpha = kind === "storm" ? 0.45 : kind === "ice" || kind === "snow" || kind === "cloud" || kind === "fog" ? 0.28 : 0.12;
  ctx.fillStyle = `rgba(255,255,255,${cloudAlpha})`;
  const drift = ((t / 8000) % 1) * w;
  for (let i = 0; i < 4; i++) {
    const x = ((i * w * 0.28 + drift) % (w + 200)) - 100;
    const y = h * (0.12 + (i % 3) * 0.06);
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.16, h * 0.05, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.08, y + 6, w * 0.1, h * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ground(ctx: CanvasRenderingContext2D, w: number, h: number, kind: WeatherKind) {
  const floor = h * 0.72;
  const g = ctx.createLinearGradient(0, floor, 0, h);
  if (kind === "ice" || kind === "snow") {
    g.addColorStop(0, "#9aa8ae");
    g.addColorStop(0.18, "#6d7878");
    g.addColorStop(1, "#2a3332");
  } else if (kind === "rain" || kind === "storm") {
    g.addColorStop(0, "#3e4a4e");
    g.addColorStop(1, "#1b2224");
  } else if (kind === "night") {
    g.addColorStop(0, "#2a3338");
    g.addColorStop(1, "#121614");
  } else {
    g.addColorStop(0, "#6d6454");
    g.addColorStop(1, "#242820");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, floor, w, h - floor);

  ctx.strokeStyle = kind === "ice" || kind === "snow" ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    const y = floor + ((i * 47) % (h - floor));
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (i % 3) * 2);
    ctx.stroke();
  }
  if (kind === "ice") {
    ctx.strokeStyle = "rgba(220, 236, 242, 0.45)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 173) % w) + 20;
      ctx.beginPath();
      ctx.moveTo(x, floor + 18);
      ctx.lineTo(x + 30, floor + 46);
      ctx.lineTo(x + 8, floor + 70);
      ctx.stroke();
    }
  }
}

function precip(ctx: CanvasRenderingContext2D, w: number, h: number, kind: WeatherKind, drops: Drop[], dt: number, near: boolean) {
  if (kind !== "ice" && kind !== "snow" && kind !== "rain" && kind !== "storm") return;
  const floor = h * 0.72;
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
    const y = drop.y * floor;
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

  ctx.fillStyle = mods.lights ? "rgba(255, 214, 150, 0.7)" : "rgba(255, 226, 186, 0.28)";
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

  // The Tacoma photo already shows the Cali Raised step sliders.
  if (vehicle.id === "tacoma" && mods.sliderStyle === "step" && mods.sliderAngle === 0) return;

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

function drawAction(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Vehicle["scene"]) {
  if (scene === "crawl") {
    ctx.fillStyle = "rgba(70, 78, 80, 0.95)";
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.8);
    ctx.lineTo(w * 0.22, h * 0.6);
    ctx.lineTo(w * 0.4, h * 0.64);
    ctx.lineTo(w * 0.34, h * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(230, 240, 244, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.74);
    ctx.lineTo(w * 0.28, h * 0.66);
    ctx.stroke();
  }
  if (scene === "street") {
    ctx.fillStyle = "rgba(16, 20, 26, 0.72)";
    const tops = [0.22, 0.08, 0.16, 0.05, 0.18];
    for (let i = 0; i < tops.length; i++) {
      const bw = w / tops.length;
      ctx.fillRect(i * bw, h * tops[i]!, bw - 3, h * 0.62 - h * tops[i]!);
    }
  }
}

export function GarageStage({
  vehicle,
  mods,
  weather,
}: {
  vehicle: Vehicle;
  mods: Mods;
  weather: WeatherNow;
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
    const drops = seedDrops(weather.kind, weather.kind === "snow" ? 70 : 110);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();

    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      cutout = cutoutFrom(img);
      box = boundsOf(cutout);
    };
    img.src = vehicle.image;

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
      sky(ctx, w, h, weather, now);
      precip(ctx, w, h, weather.kind, drops, dt * 60, false);
      ground(ctx, w, h, weather.kind);
      drawAction(ctx, w, h, vehicle.scene);

      if (cutout && box) {
        const key = JSON.stringify(mods);
        if (!styled || key !== styleKey) {
          styled = bakeLook(cutout, box, mods);
          styleKey = key;
        }
        const maxW = w * 0.84;
        const maxH = h * 0.58;
        const scale = Math.min(maxW / box.w, maxH / box.h);
        const dw = box.w * scale;
        const dh = box.h * scale;
        const dx = (w - dw) / 2;
        const lift = mods.stance === "lifted" ? -h * 0.035 : mods.stance === "slammed" ? h * 0.02 : 0;
        const dy = h * 0.74 - dh + lift;

        if (weather.kind === "ice" || weather.kind === "rain" || weather.kind === "storm") {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, h * 0.74, w, h);
          ctx.clip();
          ctx.translate(0, h * 0.74);
          ctx.scale(1, -0.32);
          ctx.translate(0, -h * 0.74);
          ctx.globalAlpha = weather.kind === "ice" ? 0.28 : 0.16;
          ctx.drawImage(styled, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
          ctx.restore();
        }

        ctx.save();
        if (weather.kind === "ice" || weather.kind === "snow" || weather.kind === "fog") {
          ctx.filter = "saturate(0.78) brightness(1.05)";
        } else if (weather.kind === "night" || weather.kind === "storm") {
          ctx.filter = "saturate(0.85) brightness(0.92)";
        }
        ctx.drawImage(styled, box.x, box.y, box.w, box.h, dx, dy, dw, dh);
        ctx.filter = "none";
        ctx.restore();
        drawBolts(ctx, vehicle, mods, dx, dy, dw, dh);
      }

      precip(ctx, w, h, weather.kind, drops, dt * 60, true);

      if (weather.kind === "ice" || weather.kind === "fog") {
        const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.75);
        vig.addColorStop(0, "rgba(255,255,255,0)");
        vig.addColorStop(1, "rgba(210, 226, 232, 0.28)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      if (!reduce) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [vehicle, mods, weather]);

  return (
    <div className="relative h-80 overflow-hidden bg-ice sm:h-96">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />
    </div>
  );
}
