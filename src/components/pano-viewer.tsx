import { useCallback, useEffect, useRef, useState } from "react";

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform float uYaw;
uniform float uPitch;
uniform float uFov;

mat3 rotY(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
}

mat3 rotX(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
}

void main() {
  vec2 ndc = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  float th = tan(uFov * 0.5);
  vec3 dir = normalize(vec3(ndc.x * th, ndc.y * th * (uRes.y / uRes.x), -1.0));
  dir = rotY(uYaw) * rotX(uPitch) * dir;
  float lon = atan(dir.x, -dir.z);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  vec2 tex = vec2(lon / 6.28318530718 + 0.5, 0.5 - lat / 3.14159265359);
  gl_FragColor = texture2D(uTex, tex);
}
`;

const MIN_FOV = 0.7;
const MAX_FOV = 1.85;
const DEFAULT_FOV = 1.4;

type PanoViewerProps = {
  src: string;
};

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "compile");
  }
  return shader;
}

function needsGyroPermission() {
  const DOE = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<"granted" | "denied">;
  };
  return typeof DOE?.requestPermission === "function";
}

export function PanoViewer({ src }: PanoViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const fovRef = useRef(DEFAULT_FOV);
  const gyroRef = useRef(false);
  const dragRef = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ dist: number; fov: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gyroOn, setGyroOn] = useState(false);
  const [gyroAvailable, setGyroAvailable] = useState(false);
  const [needsPermission, setNeedsPermission] = useState(false);

  const resetView = useCallback(() => {
    yawRef.current = 0;
    pitchRef.current = 0;
    fovRef.current = DEFAULT_FOV;
  }, []);

  useEffect(() => {
    setGyroAvailable(typeof window !== "undefined" && "DeviceOrientationEvent" in window);
    setNeedsPermission(needsGyroPermission());
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) {
      setError("This browser cannot open the cabin panorama.");
      return;
    }

    let alive = true;
    let raf = 0;
    let texture: WebGLTexture | null = null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setError("The cabin panorama failed to start.");
      return;
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uTex = gl.getUniformLocation(program, "uTex");
    const uRes = gl.getUniformLocation(program, "uRes");
    const uYaw = gl.getUniformLocation(program, "uYaw");
    const uPitch = gl.getUniformLocation(program, "uPitch");
    const uFov = gl.getUniformLocation(program, "uFov");

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!alive) return;
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      const pot = (n: number) => n > 0 && (n & (n - 1)) === 0;
      const wrapS = pot(img.naturalWidth) && pot(img.naturalHeight) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      setReady(true);
    };
    img.onerror = () => {
      if (alive) setError("The cabin panorama did not load.");
    };
    img.src = src;

    const draw = () => {
      if (!alive) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uYaw, yawRef.current);
      gl.uniform1f(uPitch, pitchRef.current);
      gl.uniform1f(uFov, fovRef.current);
      gl.uniform1i(uTex, 0);
      if (texture) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const next = fovRef.current * (event.deltaY > 0 ? 1.06 : 0.94);
      fovRef.current = Math.min(MAX_FOV, Math.max(MIN_FOV, next));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      alive = false;
      canvas.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(raf);
      if (texture) gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (buf) gl.deleteBuffer(buf);
    };
  }, [src]);

  useEffect(() => {
    if (!gyroOn) return;
    const onOrient = (event: DeviceOrientationEvent) => {
      if (dragRef.current) return;
      const alpha = event.alpha ?? 0;
      const beta = event.beta ?? 0;
      const gamma = event.gamma ?? 0;
      yawRef.current = (-alpha * Math.PI) / 180;
      pitchRef.current = Math.max(-1.2, Math.min(1.2, ((beta - 90) * Math.PI) / 180 + (gamma * Math.PI) / 720));
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [gyroOn]);

  async function enableGyro() {
    const DOE = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    try {
      if (typeof DOE.requestPermission === "function") {
        const result = await DOE.requestPermission();
        if (result !== "granted") return;
      }
      gyroRef.current = true;
      setGyroOn(true);
    } catch {
      setGyroOn(false);
    }
  }

  function pointerDistance() {
    const pts = [...pointersRef.current.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
  }

  if (error) {
    return (
      <div className="grid h-full place-items-center bg-ink px-6 text-center text-sm text-mute">
        {error}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      {!ready ? (
        <div className="absolute inset-x-0 top-0 h-1 bg-white/10">
          <div className="h-full w-1/3 animate-pulse bg-brass" />
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        aria-label="360 cabin panorama"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointersRef.current.size === 2) {
            pinchRef.current = { dist: pointerDistance(), fov: fovRef.current };
            return;
          }
          dragRef.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            yaw: yawRef.current,
            pitch: pitchRef.current,
          };
        }}
        onPointerMove={(event) => {
          if (pointersRef.current.has(event.pointerId)) {
            pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          }
          if (pinchRef.current && pointersRef.current.size >= 2) {
            const dist = pointerDistance();
            if (pinchRef.current.dist > 0) {
              const next = pinchRef.current.fov * (pinchRef.current.dist / dist);
              fovRef.current = Math.min(MAX_FOV, Math.max(MIN_FOV, next));
            }
            return;
          }
          const drag = dragRef.current;
          if (!drag || drag.id !== event.pointerId) return;
          const dx = event.clientX - drag.x;
          const dy = event.clientY - drag.y;
          yawRef.current = drag.yaw - dx * 0.005;
          pitchRef.current = Math.max(-1.2, Math.min(1.2, drag.pitch + dy * 0.005));
        }}
        onPointerUp={(event) => {
          pointersRef.current.delete(event.pointerId);
          if (pointersRef.current.size < 2) pinchRef.current = null;
          if (dragRef.current?.id === event.pointerId) dragRef.current = null;
        }}
        onPointerCancel={(event) => {
          pointersRef.current.delete(event.pointerId);
          pinchRef.current = null;
          dragRef.current = null;
        }}
      />

      <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={resetView}
          className="min-h-11 rounded-full border border-white/25 bg-black/55 px-4 text-sm text-white"
        >
          Reset
        </button>
        {gyroAvailable ? (
          <button
            type="button"
            onClick={() => {
              if (gyroOn) {
                gyroRef.current = false;
                setGyroOn(false);
                return;
              }
              void enableGyro();
            }}
            className="min-h-11 rounded-full border border-white/25 bg-black/55 px-4 text-sm text-white"
          >
            {gyroOn ? "Gyro on" : needsPermission ? "Enable gyro" : "Use gyro"}
          </button>
        ) : null}
      </div>

      <p className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-xs text-mute">
        Drag to look around
      </p>
    </div>
  );
}
