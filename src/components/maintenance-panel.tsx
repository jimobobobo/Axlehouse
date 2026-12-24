import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Trash2, Wrench } from "lucide-react";
import { LinkedDocuments, VehicleDocuments } from "@/components/vehicle-documents";
import { logDocuments, serviceDocuments } from "@/lib/documents";
import { useVehicleDocuments } from "@/lib/use-vehicle-documents";
import {
  activeInterval,
  formatUsage,
  lastReading,
  nextDueReading,
  remain,
  serviceTone,
  timeTone,
  worseTone,
  type Service,
  type Vehicle,
} from "@/lib/fleet";
import {
  buildLog,
  draftFromLog,
  emptyDraft,
  formatCost,
  formatLogDate,
  isOtherService,
  latestLogForService,
  logsForVehicle,
  otherServiceId,
  type LogDraft,
  type MaintenanceLog,
} from "@/lib/logs";

function dueLine(left: number, unit: Vehicle["unit"], tone: "due" | "soon" | "ok", service: Service, last: number): string {
  if (service.once && typeof service.firstDue === "number" && last >= service.firstDue) {
    return "On schedule · initial service logged";
  }
  const amount = unit === "hours" ? Math.abs(left).toLocaleString(undefined, { maximumFractionDigits: 1 }) : Math.abs(Math.round(left)).toLocaleString();
  const suffix = unit === "hours" ? "hr" : "mi";
  const status = tone === "due" ? "Due now" : tone === "soon" ? "Due soon" : "On schedule";
  return `${status} · ${amount} ${suffix} ${left >= 0 ? "left" : "over"}`;
}

function itemTone(service: Service, usage: number, lastDone: Record<string, number>, lastDates: Record<string, string>) {
  const last = lastReading(service, lastDone[service.id]);
  const left = remain(service, usage, last);
  const tone = worseTone(serviceTone(left, activeInterval(service, last)), timeTone(service, lastDates[service.id], last));
  return { last, left, tone };
}

export function MaintenancePanel({
  vehicle,
  usage,
  lastDone,
  lastDates,
  logs,
  score,
  dueCount,
  accent,
  focusServiceId,
  onFocusHandled,
  onSave,
  onDelete,
}: {
  vehicle: Vehicle;
  usage: number;
  lastDone: Record<string, number>;
  lastDates: Record<string, string>;
  logs: MaintenanceLog[];
  score: number;
  dueCount: number;
  accent: string;
  focusServiceId: string | null;
  onFocusHandled: () => void;
  onSave: (log: MaintenanceLog) => void;
  onDelete: (id: string) => void;
}) {
  const vehicleLogs = logsForVehicle(logs, vehicle.id);
  const [draft, setDraft] = useState<LogDraft>(() => emptyDraft(usage));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const unitLabel = vehicle.unit === "hours" ? "Hours" : "Mileage";
  const { documents, loadError, save: saveDocument, remove: removeDocument, unlinkLog } = useVehicleDocuments();
  const [openDocumentId, setOpenDocumentId] = useState<string | null>(null);
  const clearOpenDocument = useCallback(() => setOpenDocumentId(null), []);

  useEffect(() => {
    setDraft(emptyDraft(usage));
    setEditingId(null);
    setFormOpen(false);
    setError("");
    setPendingDelete(null);
    setOpenDocumentId(null);
  }, [vehicle.id]);

  useEffect(() => {
    if (!focusServiceId) return;
    const service = vehicle.services.find((item) => item.id === focusServiceId);
    setEditingId(null);
    setDraft({
      ...emptyDraft(usage),
      serviceId: service?.id ?? otherServiceId(),
      service: service?.name ?? "",
    });
    setFormOpen(true);
    setError("");
    onFocusHandled();
  }, [focusServiceId, usage, vehicle.services, onFocusHandled]);

  function openNew() {
    const first = vehicle.services[0];
    setEditingId(null);
    setDraft({
      ...emptyDraft(usage),
      serviceId: first?.id ?? otherServiceId(),
      service: first?.name ?? "",
    });
    setFormOpen(true);
    setError("");
  }

  function openEdit(log: MaintenanceLog) {
    setEditingId(log.id);
    setDraft(draftFromLog(log));
    setFormOpen(true);
    setError("");
    setPendingDelete(null);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setDraft(emptyDraft(usage));
    setError("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const log = buildLog(vehicle, draft, editingId ?? undefined);
    if (!log) {
      setError("Add the service, a date, and the mileage or hours. Cost can stay blank.");
      return;
    }
    onSave(log);
    closeForm();
  }

  const careNotes = vehicle.services
    .map((service) => {
      const { left, tone } = itemTone(service, usage, lastDone, lastDates);
      return { service, left, tone };
    })
    .filter((item) => item.tone !== "ok")
    .sort((a, b) => a.left - b.left);

  return (
    <section className="space-y-4" aria-label="Maintenance">
      <div className="flex items-center justify-between rounded-3xl border border-white/15 bg-black/35 p-4">
        <div>
          <p className="text-xs text-mute">Health</p>
          <p className="font-display text-5xl leading-none">{score}</p>
        </div>
        <div className="text-right">
          <p className="max-w-40 text-sm text-mute">{dueCount === 0 ? "Nothing overdue." : `${dueCount} item${dueCount === 1 ? "" : "s"} due.`}</p>
          <p className="mt-1 text-xs text-mute">{formatUsage(usage, vehicle.unit)}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-label text-sm tracking-[0.18em] text-white uppercase">Service log</p>
          <button type="button" onClick={openNew} className="min-h-11 rounded-full bg-brass px-4 text-sm font-medium text-ink">
            Add log
          </button>
        </div>
        <p className="mb-3 text-sm text-mute">Record the work you had done on this {vehicle.short}. Saved on this device with the rest of the garage.</p>

        {formOpen ? (
          <form onSubmit={submit} className="mb-4 space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3" aria-label={editingId ? "Edit maintenance log" : "Add maintenance log"}>
            <p className={"font-label text-xs tracking-[0.16em] uppercase " + accent}>{editingId ? "Edit log" : "New log"}</p>
            <label className="block text-xs text-mute" htmlFor="log-service">
              Service
              <select
                id="log-service"
                value={draft.serviceId}
                onChange={(event) => {
                  const serviceId = event.target.value;
                  const picked = vehicle.services.find((item) => item.id === serviceId);
                  setDraft((current) => ({
                    ...current,
                    serviceId,
                    service: picked?.name ?? (isOtherService(serviceId) ? current.service : ""),
                  }));
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
              >
                {vehicle.services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
                <option value={otherServiceId()}>Other service</option>
              </select>
            </label>
            {isOtherService(draft.serviceId) ? (
              <label className="block text-xs text-mute" htmlFor="log-service-name">
                What was done
                <input
                  id="log-service-name"
                  value={draft.service}
                  onChange={(event) => setDraft((current) => ({ ...current, service: event.target.value }))}
                  placeholder="Service performed"
                  className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
                />
              </label>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs text-mute" htmlFor="log-date">
                Date
                <input
                  id="log-date"
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                  className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
                />
              </label>
              <label className="block text-xs text-mute" htmlFor="log-mileage">
                {unitLabel}
                <input
                  id="log-mileage"
                  inputMode="decimal"
                  value={draft.mileage}
                  onChange={(event) => setDraft((current) => ({ ...current, mileage: event.target.value }))}
                  className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
                />
              </label>
            </div>
            <label className="block text-xs text-mute" htmlFor="log-cost">
              Cost (optional)
              <input
                id="log-cost"
                inputMode="decimal"
                value={draft.cost}
                onChange={(event) => setDraft((current) => ({ ...current, cost: event.target.value }))}
                placeholder="0.00"
                className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
              />
            </label>
            <label className="block text-xs text-mute" htmlFor="log-notes">
              Notes (optional)
              <textarea
                id="log-notes"
                value={draft.notes}
                onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                rows={3}
                className="mt-1 w-full rounded-xl border border-white/25 bg-black/40 px-3 py-2 text-sm text-bone outline-none"
              />
            </label>
            {error ? <p className="text-sm text-amber">{error}</p> : null}
            <div className="flex gap-2">
              <button type="submit" className="min-h-11 flex-1 rounded-full bg-brass px-4 text-sm font-medium text-ink">
                {editingId ? "Save changes" : "Save log"}
              </button>
              <button type="button" onClick={closeForm} className="min-h-11 rounded-full border border-white/30 px-4 text-sm text-white">
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {vehicleLogs.length === 0 ? (
          <p className="text-sm text-mute">No service logged for this rig yet. Add the work you actually had done.</p>
        ) : (
          <ul className="space-y-2">
            {vehicleLogs.map((log) => (
              <li key={log.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-start gap-3">
                  <Wrench className={"mt-1 size-4 shrink-0 " + accent} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-white">{log.service}</p>
                    <p className="text-xs text-mute">
                      {formatLogDate(log.date)} · {formatUsage(log.mileage, vehicle.unit)}
                      {log.cost !== null ? ` · ${formatCost(log.cost)}` : ""}
                    </p>
                    {log.notes ? <p className="mt-1 text-xs text-mute">{log.notes}</p> : null}
                    <LinkedDocuments documents={logDocuments(documents, vehicle.id, log.id)} onOpen={setOpenDocumentId} />
                  </div>
                </div>
                {pendingDelete === log.id ? (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(log.id);
                        void unlinkLog(log.id);
                        setPendingDelete(null);
                        if (editingId === log.id) closeForm();
                      }}
                      className="min-h-11 flex-1 rounded-full bg-amber px-3 text-sm font-medium text-ink"
                    >
                      Delete this log
                    </button>
                    <button type="button" onClick={() => setPendingDelete(null)} className="min-h-11 rounded-full border border-white/30 px-3 text-sm text-white">
                      Keep
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => openEdit(log)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white">
                      <Pencil className="size-3.5" />
                      Edit
                    </button>
                    <button type="button" onClick={() => setPendingDelete(log.id)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white">
                      <Trash2 className="size-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <VehicleDocuments
        vehicle={vehicle}
        logs={logs}
        documents={documents}
        loadError={loadError}
        accent={accent}
        onSave={saveDocument}
        onDelete={removeDocument}
        onApplyLogCost={(logId, cost) => {
          const log = logs.find((item) => item.id === logId);
          if (log && log.cost !== cost) onSave({ ...log, cost });
        }}
        openId={openDocumentId}
        onOpenHandled={clearOpenDocument}
      />

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className="mb-2 font-label text-sm tracking-[0.18em] text-white uppercase">Manufacturer schedule</p>
        <p className="text-sm text-white">{vehicle.schedule.title}</p>
        <p className="mt-1 text-xs text-mute">
          {vehicle.name}
          {vehicle.engine ? ` · ${vehicle.engine}` : ""}
        </p>
        <p className="mt-2 text-sm text-mute">{vehicle.schedule.detail}</p>
        {vehicle.schedule.url ? (
          <a className={"mt-2 inline-flex min-h-11 items-center text-sm " + accent} href={vehicle.schedule.url} target="_blank" rel="noreferrer">
            Open the source
          </a>
        ) : null}
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className="mb-3 font-label text-sm tracking-[0.18em] text-white uppercase">Upcoming service</p>
        <ul className="space-y-2">
          {vehicle.services.map((service) => {
            const { last, left, tone } = itemTone(service, usage, lastDone, lastDates);
            const latest = latestLogForService(vehicle, logs, service);
            return (
              <li key={service.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-start gap-3">
                  <Wrench className={"mt-1 size-4 shrink-0 " + (tone === "due" ? "text-amber" : accent)} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{service.name}</p>
                    <p className="text-xs text-mute">{service.intervalLabel}</p>
                    <p className="text-xs text-mute">{dueLine(left, vehicle.unit, tone, service, last)}</p>
                    {service.once && last >= (service.firstDue ?? service.interval) ? (
                      <p className="text-xs text-mute">This first-hour service is complete.</p>
                    ) : (
                      <p className="text-xs text-mute">Next due at {formatUsage(nextDueReading(service, last), vehicle.unit)}</p>
                    )}
                    {latest ? (
                      <p className="text-xs text-mute">
                        Last logged {formatLogDate(latest.date)} at {formatUsage(latest.mileage, vehicle.unit)}
                      </p>
                    ) : (
                      <p className="text-xs text-mute">
                        No log yet for this item. Last reading on file is {formatUsage(last, vehicle.unit)}.
                      </p>
                    )}
                    <LinkedDocuments documents={serviceDocuments(documents, vehicle.id, service.id)} onOpen={setOpenDocumentId} />
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="min-h-11 rounded-xl border border-white/25 px-3 text-sm"
                    onClick={() => {
                      setEditingId(null);
                      setDraft({
                        ...emptyDraft(usage),
                        serviceId: service.id,
                        service: service.name,
                      });
                      setFormOpen(true);
                      setError("");
                    }}
                  >
                    Log
                  </button>
                  {vehicle.rockauto ? (
                    <a className="min-h-11 rounded-xl bg-brass px-3 py-3 text-sm font-medium text-ink" href={vehicle.rockauto} target="_blank" rel="noreferrer">
                      Parts
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className="mb-3 font-label text-sm tracking-[0.18em] text-white uppercase">Care</p>
        {careNotes.length === 0 ? (
          <p className="text-sm text-mute">Every scheduled item on this rig is outside the due window at {formatUsage(usage, vehicle.unit)}.</p>
        ) : (
          <ul className="space-y-2">
            {careNotes.map(({ service, left, tone }) => (
              <li key={service.id} className="text-sm text-mute">
                <span className="text-white">{service.name}</span>
                {" · "}
                {tone === "due" ? "due now" : "due soon"}
                {" at "}
                {formatUsage(usage, vehicle.unit)}
                {left < 0 ? ` (${Math.abs(Math.round(left)).toLocaleString()} ${vehicle.unit === "hours" ? "hr" : "mi"} over)` : ""}.
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-mute">
          Upcoming windows use this rig’s current reading, the manufacturer intervals above, and the logs you add. A logged date also counts the month limit when the factory lists one.
        </p>
      </div>
    </section>
  );
}
