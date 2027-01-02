export const SPIN_FRAME_COUNT = 24;
export const SPIN_STEP_DEG = 15;
export const SPIN_WIDTH = 1600;
export const SPIN_HEIGHT = 900;
/** Driver-side frame, matching the current home photo. */
export const SPIN_START_FRAME = 18;

export type SpinFrame = {
  index: number;
  src: string;
  angleDeg: number;
};

export type SpinSet = {
  id: string;
  frames: SpinFrame[];
  startFrame: number;
  width: number;
  height: number;
};

export type PanoSet = {
  src: string;
};

const TEST_SPIN_ID = "_test";
const TEST_PANO_SRC = "/pano/_test.jpg";

/**
 * Present frames per vehicle. Drop matching PNGs into `public/spin/<id>/`
 * and list the indices here. Partial sets are valid: the first delivery is
 * 00, 03, 06, 09, 12, 15, 18, 21.
 */
const SPIN_PRESENT: Record<string, readonly number[]> = {
  // Real truck frames land here later. Empty means the home photo fallback.
};

const PANO_PRESENT: Record<string, string> = {
  // Real cabin panoramas land here later as `/pano/<id>-cabin.jpg`.
};

const TEST_SPIN_FRAMES: readonly number[] = Array.from({ length: SPIN_FRAME_COUNT }, (_, i) => i);

export function spinTestEnabled(search: string): boolean {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return params.get("spin-test") === "1";
}

export function frameSrc(vehicleId: string, index: number): string {
  return `/spin/${vehicleId}/${String(index).padStart(2, "0")}.png`;
}

export function angleForFrame(index: number): number {
  return ((index % SPIN_FRAME_COUNT) + SPIN_FRAME_COUNT) % SPIN_FRAME_COUNT * SPIN_STEP_DEG;
}

export function orderedFrames(vehicleId: string, present: readonly number[]): SpinFrame[] {
  return [...present]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < SPIN_FRAME_COUNT)
    .sort((a, b) => a - b)
    .map((index) => ({
      index,
      src: frameSrc(vehicleId, index),
      angleDeg: angleForFrame(index),
    }));
}

export function nearestFrameIndex(frames: SpinFrame[], wanted: number): number {
  if (frames.length === 0) return 0;
  let best = 0;
  let bestDist = SPIN_FRAME_COUNT;
  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i]!;
    const raw = Math.abs(frame.index - wanted);
    const dist = Math.min(raw, SPIN_FRAME_COUNT - raw);
    if (dist < bestDist) {
      best = i;
      bestDist = dist;
    }
  }
  return best;
}

function setFromPresent(id: string, present: readonly number[]): SpinSet | null {
  const frames = orderedFrames(id, present);
  if (frames.length === 0) return null;
  return {
    id,
    frames,
    startFrame: SPIN_START_FRAME,
    width: SPIN_WIDTH,
    height: SPIN_HEIGHT,
  };
}

export function spinSetFor(vehicleId: string, test: boolean): SpinSet | null {
  if (test) return setFromPresent(TEST_SPIN_ID, TEST_SPIN_FRAMES);
  return setFromPresent(vehicleId, SPIN_PRESENT[vehicleId] ?? []);
}

export function panoFor(vehicleId: string, test: boolean): PanoSet | null {
  if (test) return { src: TEST_PANO_SRC };
  const src = PANO_PRESENT[vehicleId];
  return src ? { src } : null;
}

export function cabinFallbackSrc(vehicleId: string): string | null {
  if (vehicleId === "tacoma") return "/fleet/tacoma-cabin.jpg";
  if (vehicleId === "4runner") return "/fleet/4runner-cabin.jpg";
  if (vehicleId === "elantra") return "/fleet/elantra-cabin.jpg";
  return null;
}

export function exteriorFallbackSrc(image: string): string {
  return image;
}
