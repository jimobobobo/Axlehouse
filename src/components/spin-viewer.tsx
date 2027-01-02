import { useCallback, useEffect, useRef, useState } from "react";
import { nearestFrameIndex, type SpinFrame } from "@/lib/spin-sets";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.2;
const DRAG_PX_PER_FRAME = 28;

type SpinViewerProps = {
  frames: SpinFrame[];
  startFrame: number;
  width: number;
  height: number;
  fallbackSrc: string;
  fallbackAlt: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function wrapIndex(index: number, count: number) {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

export function SpinFallback({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-ink px-4">
      <img src={src} alt={alt} className="max-h-[78%] max-w-full object-contain" />
      <p className="mt-4 rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm text-bone">360 view coming soon</p>
    </div>
  );
}

export function SpinViewer({ frames, startFrame, width, height, fallbackSrc, fallbackAlt }: SpinViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const frameRef = useRef(0);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    frame: number;
    panX: number;
    panY: number;
    pinching: boolean;
    lastX: number;
    lastT: number;
  } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const inertiaRef = useRef(0);
  const drawRafRef = useRef(0);
  const inertiaRafRef = useRef(0);
  const lastTsRef = useRef(0);

  const startIndex = nearestFrameIndex(frames, startFrame);
  const [frameIndex, setFrameIndex] = useState(startIndex);
  const [loadedCount, setLoadedCount] = useState(0);
  const [startReady, setStartReady] = useState(false);
  const [zoom, setZoom] = useState(1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    const pixelW = Math.max(1, Math.floor(cssW * dpr));
    const pixelH = Math.max(1, Math.floor(cssH * dpr));
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0b0908";
    ctx.fillRect(0, 0, cssW, cssH);

    const frameAspect = width / height;
    const viewAspect = cssW / cssH;
    let drawW = cssW;
    let drawH = cssH;
    if (viewAspect > frameAspect) {
      drawH = cssH * 0.92;
      drawW = drawH * frameAspect;
    } else {
      drawW = cssW * 0.96;
      drawH = drawW / frameAspect;
    }
    const zoomNow = zoomRef.current;
    drawW *= zoomNow;
    drawH *= zoomNow;
    const dx = (cssW - drawW) / 2 + panRef.current.x;
    const dy = (cssH - drawH) / 2 + panRef.current.y;

    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(cssW / 2 + panRef.current.x, dy + drawH * 0.86, drawW * 0.28, Math.max(8, drawH * 0.045), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const img = imagesRef.current[frameRef.current];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }
  }, [height, width]);

  const scheduleDraw = useCallback(() => {
    if (drawRafRef.current) return;
    drawRafRef.current = requestAnimationFrame(() => {
      drawRafRef.current = 0;
      draw();
    });
  }, [draw]);

  const setFrame = useCallback(
    (next: number) => {
      const wrapped = wrapIndex(Math.round(next), frames.length);
      frameRef.current = wrapped;
      setFrameIndex(wrapped);
      scheduleDraw();
    },
    [frames.length, scheduleDraw],
  );

  const resetView = useCallback(() => {
    inertiaRef.current = 0;
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setFrame(startIndex);
  }, [setFrame, startIndex]);

  useEffect(() => {
    frameRef.current = startIndex;
    setFrameIndex(startIndex);
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
  }, [frames, startIndex]);

  useEffect(() => {
    let cancelled = false;
    imagesRef.current = frames.map(() => null);
    setLoadedCount(0);
    setStartReady(false);

    const loadOne = (index: number) =>
      new Promise<void>((resolve) => {
        const frame = frames[index];
        if (!frame) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (!cancelled) {
            imagesRef.current[index] = img;
            setLoadedCount((count) => count + 1);
            if (index === startIndex) setStartReady(true);
            scheduleDraw();
          }
          resolve();
        };
        img.onerror = () => {
          if (!cancelled) {
            setLoadedCount((count) => count + 1);
            if (index === startIndex) setStartReady(true);
          }
          resolve();
        };
        img.src = frame.src;
      });

    if (frames.length === 0) {
      setStartReady(true);
      return;
    }

    void loadOne(startIndex).then(async () => {
      for (let i = 0; i < frames.length; i++) {
        if (cancelled) return;
        if (i === startIndex) continue;
        await loadOne(i);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [frames, scheduleDraw, startIndex]);

  const applyZoom = useCallback(
    (next: number, originX?: number, originY?: number) => {
      const canvas = canvasRef.current;
      const prev = zoomRef.current;
      const zoomNow = clamp(next, MIN_ZOOM, MAX_ZOOM);
      if (canvas && originX !== undefined && originY !== undefined && prev !== zoomNow) {
        const rect = canvas.getBoundingClientRect();
        const cx = originX - rect.left - rect.width / 2;
        const cy = originY - rect.top - rect.height / 2;
        const scale = zoomNow / prev;
        panRef.current = {
          x: cx - (cx - panRef.current.x) * scale,
          y: cy - (cy - panRef.current.y) * scale,
        };
      }
      if (zoomNow === 1) panRef.current = { x: 0, y: 0 };
      zoomRef.current = zoomNow;
      setZoom(zoomNow);
      scheduleDraw();
    },
    [scheduleDraw],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => scheduleDraw());
    observer.observe(canvas);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY > 0 ? 0.92 : 1.08;
      applyZoom(zoomRef.current * factor, event.clientX, event.clientY);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    scheduleDraw();
    return () => {
      observer.disconnect();
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [applyZoom, scheduleDraw]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        inertiaRef.current = 0;
        setFrame(frameRef.current - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        inertiaRef.current = 0;
        setFrame(frameRef.current + 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        resetView();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resetView, setFrame]);

  useEffect(() => {
    const tick = (ts: number) => {
      const last = lastTsRef.current || ts;
      lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      if (Math.abs(inertiaRef.current) > 0.2 && !dragRef.current) {
        const step = inertiaRef.current * dt;
        if (Math.abs(step) >= 0.5) setFrame(frameRef.current + Math.round(step));
        inertiaRef.current *= Math.pow(0.04, dt);
      } else if (!dragRef.current) {
        inertiaRef.current = 0;
      }
      inertiaRafRef.current = requestAnimationFrame(tick);
    };
    inertiaRafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(inertiaRafRef.current);
  }, [setFrame]);

  function pointerDistance() {
    const pts = [...pointersRef.current.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
  }

  if (frames.length === 0) {
    return <SpinFallback src={fallbackSrc} alt={fallbackAlt} />;
  }

  const progress = loadedCount / frames.length;
  const current = frames[frameIndex] ?? frames[0]!;

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink outline-none" tabIndex={0}>
      {!startReady ? (
        <img
          src={frames[startIndex]?.src}
          alt=""
          className="pointer-events-none absolute inset-0 m-auto max-h-full max-w-full object-contain"
        />
      ) : null}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        aria-label={`360 exterior, frame ${String(current.index).padStart(2, "0")}, ${current.angleDeg} degrees`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          inertiaRef.current = 0;
          if (pointersRef.current.size === 2) {
            pinchRef.current = { dist: pointerDistance(), zoom: zoomRef.current };
            if (dragRef.current) dragRef.current.pinching = true;
            return;
          }
          dragRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            frame: frameRef.current,
            panX: panRef.current.x,
            panY: panRef.current.y,
            pinching: false,
            lastX: event.clientX,
            lastT: performance.now(),
          };
        }}
        onPointerMove={(event) => {
          if (pointersRef.current.has(event.pointerId)) {
            pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          }
          if (pinchRef.current && pointersRef.current.size >= 2) {
            const dist = pointerDistance();
            if (pinchRef.current.dist > 0) applyZoom(pinchRef.current.zoom * (dist / pinchRef.current.dist));
            return;
          }
          const drag = dragRef.current;
          if (!drag || drag.pointerId !== event.pointerId || drag.pinching) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          if (zoomRef.current > 1.02 && Math.abs(dy) > Math.abs(dx) * 0.7) {
            panRef.current = { x: drag.panX + dx, y: drag.panY + dy };
            scheduleDraw();
            return;
          }
          const deltaFrames = -dx / DRAG_PX_PER_FRAME;
          setFrame(drag.frame + deltaFrames);
          const now = performance.now();
          const dt = Math.max(8, now - drag.lastT);
          inertiaRef.current = (-(event.clientX - drag.lastX) / DRAG_PX_PER_FRAME) * (1000 / dt) * 0.18;
          drag.lastX = event.clientX;
          drag.lastT = now;
        }}
        onPointerUp={(event) => {
          pointersRef.current.delete(event.pointerId);
          if (pointersRef.current.size < 2) pinchRef.current = null;
          if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
        }}
        onPointerCancel={(event) => {
          pointersRef.current.delete(event.pointerId);
          pinchRef.current = null;
          dragRef.current = null;
        }}
      />

      {progress < 1 ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <div className="h-full bg-brass transition-[width]" style={{ width: `${Math.max(6, progress * 100)}%` }} />
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-between gap-3 px-3 sm:px-5">
        <p className="rounded-full border border-white/15 bg-black/55 px-3 py-1.5 font-label text-xs tracking-[0.14em] text-bone uppercase">
          {String(current.index).padStart(2, "0")} · {current.angleDeg}°
        </p>
        <p className="hidden text-xs text-mute sm:block">Drag or use arrow keys</p>
      </div>

      <button
        type="button"
        onClick={resetView}
        className="absolute top-3 right-3 min-h-11 rounded-full border border-white/25 bg-black/55 px-4 text-sm text-white"
      >
        Reset
      </button>

      {zoom > 1.02 ? (
        <p className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-xs text-mute">
          {zoom.toFixed(1)}×
        </p>
      ) : null}
    </div>
  );
}
