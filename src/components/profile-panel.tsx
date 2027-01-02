import { useState } from "react";
import { fleet, type Vehicle } from "@/lib/fleet";
import {
  exportLocalData,
  formatDistance,
  resetLocalData,
  type DistanceUnit,
  type ProfilePrefs,
} from "@/lib/profile";

export function ProfilePanel({
  vehicle,
  usageById,
  prefs,
  accent,
  onPrefs,
  onChoose,
}: {
  vehicle: Vehicle;
  usageById: Record<string, number>;
  prefs: ProfilePrefs;
  accent: string;
  onPrefs: (next: ProfilePrefs) => void;
  onChoose: (id: string) => void;
}) {
  const [nameDraft, setNameDraft] = useState(prefs.ownerName);
  const [editingName, setEditingName] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [note, setNote] = useState("");

  function saveName() {
    const next = nameDraft.trim() || "Jimmy Garcia";
    onPrefs({ ...prefs, ownerName: next });
    setNameDraft(next);
    setEditingName(false);
  }

  function downloadExport() {
    const blob = new Blob([exportLocalData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "axlehouse-data.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    setNote("Garage data downloaded.");
  }

  async function toggleNotifications() {
    const next = !prefs.notifications;
    if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // Keep the in-app preference even if the browser blocks the prompt.
      }
    }
    onPrefs({ ...prefs, notifications: next });
  }

  return (
    <section className="space-y-4" aria-label="Profile">
      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Owner</p>
        {editingName ? (
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              saveName();
            }}
          >
            <label className="sr-only" htmlFor="owner-name">
              Owner name
            </label>
            <input
              id="owner-name"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              className="min-h-11 flex-1 rounded-full border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            />
            <button type="submit" className="min-h-11 rounded-full bg-brass px-4 text-sm font-medium text-ink">
              Save
            </button>
          </form>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="font-display text-4xl leading-none text-white">{prefs.ownerName}</p>
            <button
              type="button"
              onClick={() => {
                setNameDraft(prefs.ownerName);
                setEditingName(true);
              }}
              className="min-h-11 rounded-full border border-white/30 px-3 text-sm text-white"
            >
              Edit
            </button>
          </div>
        )}
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className={"mb-3 font-label text-sm tracking-[0.18em] uppercase " + accent}>Vehicles</p>
        <ul className="space-y-2">
          {fleet.map((item) => {
            const usage = usageById[item.id] ?? item.usage;
            const on = item.id === vehicle.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onChoose(item.id)}
                  className={
                    "flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-3 text-left " +
                    (on ? "border-brass bg-white/10" : "border-white/10 bg-white/5")
                  }
                >
                  <span>
                    <span className="block text-sm text-white">{item.name}</span>
                    <span className="block text-xs text-mute">{formatDistance(usage, item.unit, prefs.distanceUnit)}</span>
                  </span>
                  <span className="text-xs text-brass">{on ? "Open" : "Switch"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className={"mb-3 font-label text-sm tracking-[0.18em] uppercase " + accent}>Units</p>
        <div className="flex gap-2">
          {(["miles", "km"] as DistanceUnit[]).map((unit) => (
            <button
              key={unit}
              type="button"
              aria-pressed={prefs.distanceUnit === unit}
              onClick={() => onPrefs({ ...prefs, distanceUnit: unit })}
              className={
                "min-h-11 flex-1 rounded-full border px-3 text-sm " +
                (prefs.distanceUnit === unit ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
              }
            >
              {unit === "km" ? "Kilometers" : "Miles"}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-mute">Hour-meter vehicles stay in hours.</p>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Notifications</p>
            <p className="mt-1 text-xs text-mute">Remind me when a service item is due.</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.notifications}
            onClick={() => void toggleNotifications()}
            className={
              "min-h-11 rounded-full border px-4 text-sm " +
              (prefs.notifications ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
            }
          >
            {prefs.notifications ? "On" : "Off"}
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className={"font-label text-sm tracking-[0.18em] uppercase " + accent}>Data</p>
        <p className="mt-2 text-sm text-mute">Garage logs, mileage, and profile settings stay on this device.</p>
        {note ? <p className="mt-2 text-sm text-brass">{note}</p> : null}
        <div className="mt-3 flex flex-col gap-2">
          <button type="button" onClick={downloadExport} className="min-h-11 rounded-full bg-brass px-4 text-sm font-medium text-ink">
            Export local data
          </button>
          {confirmReset ? (
            <div className="rounded-2xl border border-amber/40 bg-amber/10 p-3">
              <p className="text-sm text-white">Reset this garage? Logs, mileage, and profile settings on this device will be cleared.</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetLocalData();
                    window.location.reload();
                  }}
                  className="min-h-11 flex-1 rounded-full bg-amber px-3 text-sm font-medium text-ink"
                >
                  Reset now
                </button>
                <button type="button" onClick={() => setConfirmReset(false)} className="min-h-11 rounded-full border border-white/30 px-3 text-sm text-white">
                  Keep data
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmReset(true)} className="min-h-11 rounded-full border border-white/30 px-4 text-sm text-white">
              Reset local data
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
