import { useMemo, useState } from "react";
import { Download, Link2, Share2, X } from "lucide-react";
import { BuildCard } from "@/components/build-card";
import { cardPngBlob } from "@/lib/build-card-art";
import {
  absoluteShareUrl,
  encodeBuild,
  snapshotFrom,
  type BuildSnapshot,
} from "@/lib/build-share";
import type { Mods, Vehicle } from "@/lib/fleet";

export function ShareBuild({
  vehicle,
  mods,
  done,
  compact = false,
}: {
  vehicle: Vehicle;
  mods: Mods;
  done: Record<string, number>;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const snapshot = useMemo(
    () => snapshotFrom(vehicle, mods, done, vehicle.usage),
    [vehicle, mods, done],
  );

  return (
    <>
      {compact ? (
        <button
          type="button"
          aria-label="Share build card"
          onClick={() => setOpen(true)}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-brass/50 bg-[#1a140f] text-brass"
        >
          <Share2 className="size-4" />
        </button>
      ) : (
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-11 w-full rounded-2xl border border-brass/40 bg-[#1a140f] px-4 text-sm text-[#f0d7a4]"
          >
            Share build card
          </button>
        </div>
      )}
      {open ? <ShareSheet snapshot={snapshot} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export function ShareSheet({
  snapshot,
  onClose,
  startBuild,
}: {
  snapshot: BuildSnapshot;
  onClose?: () => void;
  startBuild?: () => void;
}) {
  const [note, setNote] = useState("Send this card to family and friends.");
  const [busy, setBusy] = useState(false);
  const token = encodeBuild(snapshot);
  const fileName = `${snapshot.vehicleId}-build-card.png`;

  async function download() {
    setBusy(true);
    try {
      const blob = await cardPngBlob(snapshot);
      saveBlob(blob, fileName);
      setNote("Card image saved.");
    } catch {
      setNote("The card image could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function nativeShare() {
    setBusy(true);
    try {
      const url = absoluteShareUrl(token);
      const blob = await cardPngBlob(snapshot);
      const file = new File([blob], fileName, { type: "image/png" });
      const payload: ShareData = {
        title: "Axlehouse build card",
        text: "A build from Axlehouse",
        url,
      };
      if (navigator.canShare?.({ files: [file] })) payload.files = [file];
      if (navigator.share) {
        await navigator.share(payload);
        setNote("Share sheet opened.");
      } else {
        await navigator.clipboard.writeText(url);
        setNote("This phone has no share sheet, so the link was copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setNote("Share cancelled.");
      } else {
        setNote("Sharing did not finish. You can still download the card or copy the link.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(absoluteShareUrl(token));
      setNote("Share link copied. Anyone with it can open this card.");
    } catch {
      setNote(absoluteShareUrl(token));
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#120e0c] px-4 py-4 text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-2xl leading-none font-semibold">Build card</p>
            <p className="mt-1 text-sm text-[#c9c0b2]">{note}</p>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 min-w-11 rounded-full border border-[#5a4324] text-[#f0d7a4]"
              aria-label="Close share card"
            >
              <X className="mx-auto size-4" />
            </button>
          ) : null}
        </div>

        <BuildCard snapshot={snapshot} />

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => void download()}
            disabled={busy}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-brass px-4 text-sm font-medium text-ink"
          >
            <Download className="size-4" />
            Download card
          </button>
          <button
            type="button"
            onClick={() => void nativeShare()}
            disabled={busy}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[#5a4324] bg-[#1a140f] px-4 text-sm text-[#f6f3ee]"
          >
            <Share2 className="size-4" />
            Share
          </button>
          <button
            type="button"
            onClick={() => void copyLink()}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-[#5a4324] bg-[#1a140f] px-4 text-sm text-[#f6f3ee]"
          >
            <Link2 className="size-4" />
            Copy link
          </button>
        </div>

        {startBuild ? (
          <button
            type="button"
            onClick={startBuild}
            className="min-h-11 rounded-2xl border border-brass/50 px-4 text-sm text-[#f0d7a4]"
          >
            Start my version of this build
          </button>
        ) : null}
      </div>
    </div>
  );
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
