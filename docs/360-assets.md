# 360 asset spec

Drop files in place and list the frames that exist in `src/lib/spin-sets.ts`. The viewers read that manifest. No viewer code changes are required when a new set arrives.

## Exterior spin

| Item | Spec |
| --- | --- |
| Count | 24 frames, one every 15° |
| Size | 1600 px wide. 1600×900 is the working size. Keep every frame the same pixel size. |
| Background | Transparent PNG. The viewer draws the app's dark scene and a soft contact shadow. |
| Format | PNG. WebP can come later. |
| Path | `public/spin/<vehicleId>/00.png` … `23.png` |
| Names | Two-digit index, zero-padded. |

### Angle order

Seen from above, numbering goes **clockwise**.

| Frame | Angle | View |
| --- | --- | --- |
| `00` | 0° | Straight-on front |
| `06` | 90° | Passenger side |
| `12` | 180° | Rear |
| `18` | 270° | Driver side |

The viewer opens on frame `18` so the first picture matches the current home photo.

### Camera and framing

- Center the truck on its **wheelbase midpoint**.
- Keep the same camera height and distance for every frame.
- Do not crop, re-center, or scale frames independently. The viewer draws every frame at the same size and position.

### Partial sets

The first delivery is eight frames: `00`, `03`, `06`, `09`, `12`, `15`, `18`, `21`.

List only the files that exist in `SPIN_PRESENT` in `src/lib/spin-sets.ts`. The viewer spins through those frames in angle order. Missing numbers are skipped.

Example for the first Tacoma drop:

```ts
const SPIN_PRESENT: Record<string, readonly number[]> = {
  tacoma: [0, 3, 6, 9, 12, 15, 18, 21],
};
```

When a vehicle has no frames, the 360 overlay shows the current single photo and a short "360 view coming soon" note. It does not fake a spin from one picture.

## Cabin panorama

| Item | Spec |
| --- | --- |
| Projection | Equirectangular, 2:1 |
| Size | 4096×2048 preferred. 2048×1024 is acceptable. |
| Format | JPEG |
| Path | `public/pano/<vehicleId>-cabin.jpg` |
| Content | Full cabin, camera at the seated eye point, horizon level, no border |

List the file in `PANO_PRESENT` in `src/lib/spin-sets.ts`:

```ts
const PANO_PRESENT: Record<string, string> = {
  tacoma: "/pano/tacoma-cabin.jpg",
};
```

When a cabin panorama is missing, the Inside tab shows the existing cabin photo (`public/fleet/tacoma-cabin.jpg` or `public/fleet/4runner-cabin.jpg`) and a "360 cabin coming soon" note.

## Test assets

Labeled test files live at `public/spin/_test/00.png` … `23.png` and `public/pano/_test.jpg`. They are a simple 3D test object and a labeled room, not Jimmy's trucks.

Real vehicle pages use the fallback until real frames are listed. Add `?spin-test=1` to the URL to open the test set.
