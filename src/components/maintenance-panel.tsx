import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Trash2, Wrench } from "lucide-react";
import { LinkedDocuments, VehicleDocuments } from "@/components/vehicle-documents";
import { logDocuments, serviceDocuments } from "@/lib/documents";
import { useVehicleDocuments } from "@/lib/use-vehicle-documents";
import {
  itemStatus,
  nextDueReading,
  type ItemStatus,
  type Service,
  type Vehicle,
} from "@/lib/fleet";
import { displayDistance, distanceUnitLabel, formatDistance, type DistanceUnit } from "@/lib/profile";
import {
  buildLog,
  draftFromLog,
  emptyDraft,
  formatCost,
  formatLogDate,
  isOtherService,
  latestLogForService,
  logsForVehicle,
  newLogId,
  otherServiceId,
  todayIso,
  type LogDraft,
  type MaintenanceLog,
} from "@/lib/logs";

function unitShort(unit: Vehicle["unit"], distanceUnit: DistanceUnit): string {
  if (unit === "hours") return "hr";
  return distanceUnit === "km" ? "km" : "mi";
}

function formatLeft(value: number, unit: Vehicle["unit"], distanceUnit: DistanceUnit): string {
  const shown = unit === "hours" ? Math.abs(value) : Math.abs(displayDistance(value, unit, distanceUnit));
  const amount = unit === "hours" ? shown.toLocaleString(undefined, { maximumFractionDigits: 1 }) : Math.round(shown).toLocaleString();
  return `${amount} ${unitShort(unit, distanceUnit)}`;
}

function dueLine(status: ItemStatus, unit: Vehicle["unit"], distanceUnit: DistanceUnit): string {
  if (status.complete) return "On schedule · this checkpoint is complete";
  const miles = `${formatLeft(status.milesLeft, unit, distanceUnit)} ${status.milesLeft >= 0 ? "left" : "over"}`;
  const months =
    status.monthsLeft === null
      ? null
      : `${Math.abs(status.monthsLeft)} month${Math.abs(status.monthsLeft) === 1 ? "" : "s"} ${status.monthsLeft >= 0 ? "left" : "over"}`;
  const label = status.tone === "due" ? "Due now" : status.tone === "soon" ? "Due soon" : "On schedule";
  return months ? `${label} · ${miles} · ${months}` : `${label} · ${miles}`;
}

function statusFor(
  service: Service,
  usage: number,
  lastDone: Record<string, number>,
  lastDates: Record<string, string>,
  asOf: Date,
): ItemStatus {
  return itemStatus(service, usage, lastDone[service.id], lastDates[service.id], asOf);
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
  asOf,
  focusServiceId,
  focusDate = false,
  distanceUnit,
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
  asOf: Date;
  focusServiceId: string | null;
  focusDate?: boolean;
  distanceUnit: DistanceUnit;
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
  const [selectedId, setSelectedId] = useState(vehicle.services[0]?.id ?? "");
  const [dateFocus, setDateFocus] = useState(false);
  const unitLabel = distanceUnitLabel(vehicle.unit, distanceUnit);
  const showUsage = (value: number) => formatDistance(value, vehicle.unit, distanceUnit);
  const selected = vehicle.services.find((item) => item.id === selectedId) ?? vehicle.services[0];
  const { documents, loadError, save: saveDocument, remove: removeDocument, unlinkLog } = useVehicleDocuments();
  const [openDocumentId, setOpenDocumentId] = useState<string | null>(null);
  const clearOpenDocument = useCallback(() => setOpenDocumentId(null), []);

  useEffect(() => {
    setDraft(emptyDraft(usage));
    setEditingId(null);
    setFormOpen(false);
    setError("");
    setPendingDelete(null);
    setSelectedId(vehicle.services[0]?.id ?? "");
    setOpenDocumentId(null);
    // Reset the panel when the selected vehicle changes. Usage is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle.id]);

  useEffect(() => {
    if (!focusServiceId) return;
    const service = vehicle.services.find((item) => item.id === focusServiceId);
    if (service) setSelectedId(service.id);
    setEditingId(null);
    setError("");
    if (service && focusDate) {
      setDraft({
        ...emptyDraft(usage),
        serviceId: service.id,
        service: service.name,
      });
      setFormOpen(true);
      setDateFocus(true);
    } else {
      setFormOpen(false);
      setDateFocus(false);
    }
    onFocusHandled();
  }, [focusServiceId, focusDate, vehicle.services, onFocusHandled, usage]);

  useEffect(() => {
    if (!formOpen || !dateFocus) return;
    const field = document.getElementById("log-date");
    field?.focus();
    setDateFocus(false);
  }, [formOpen, dateFocus]);

  function openDateLog(service: Service) {
    setSelectedId(service.id);
    setEditingId(null);
    setDraft({
      ...emptyDraft(usage),
      serviceId: service.id,
      service: service.name,
    });
    setFormOpen(true);
    setError("");
    setDateFocus(true);
  }

  function openNew() {
    const first = selected ?? vehicle.services[0];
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
    if (log.serviceId) setSelectedId(log.serviceId);
    closeForm();
  }

  function markDone(service: Service) {
    onSave({
      id: newLogId(),
      vehicleId: vehicle.id,
      serviceId: service.id,
      service: service.name,
      date: todayIso(),
      mileage: usage,
      notes: "",
      cost: null,
    });
  }

  const careNotes = vehicle.services
    .map((service) => {
      const status = statusFor(service, usage, lastDone, lastDates, asOf);
      return { service, status };
    })
    .filter((item) => item.status.tone !== "ok")
    .sort((a, b) => a.status.milesLeft - b.status.milesLeft);

  const selectedStatus = selected ? statusFor(selected, usage, lastDone, lastDates, asOf) : null;
  const selectedLog = selected ? latestLogForService(vehicle, logs, selected) : undefined;

  return (
    <section className="space-y-4" aria-label="Maintenance">
      <div className="flex items-center justify-between rounded-3xl border border-white/15 bg-black/35 p-4">
        <div>
          <p className="text-xs text-mute">Health</p>
          <p className="font-display text-5xl leading-none">{score}</p>
        </div>
        <div className="text-right">
          <p className="max-w-40 text-sm text-mute">{dueCount === 0 ? "Nothing overdue." : `${dueCount} item${dueCount === 1 ? "" : "s"} due.`}</p>
          <p className="mt-1 text-xs text-mute">{showUsage(usage)}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
        <p className="mb-3 font-label text-sm tracking-[0.18em] text-white uppercase">Service items</p>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={`${vehicle.short} maintenance items`}>
          {vehicle.services.map((service) => {
            const status = statusFor(service, usage, lastDone, lastDates, asOf);
            const on = selected?.id === service.id;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setSelectedId(service.id)}
                className={
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm " +
                  (on ? "border-brass bg-white/10 text-bone" : "border-white/30 text-mute")
                }
              >
                <span className={"size-2 rounded-full " + (status.tone === "due" ? "bg-amber" : status.tone === "soon" ? "bg-ice" : "bg-white/30")} />
                {service.name}
              </button>
            );
          })}
        </div>

        {selected && selectedStatus ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4" role="tabpanel" aria-label={selected.name}>
            <div className="flex items-start gap-3">
              <Wrench className={"mt-1 size-4 shrink-0 " + (selectedStatus.tone === "due" ? "text-amber" : accent)} />
              <div className="min-w-0 flex-1">
                <p className="text-base text-white">{selected.name}</p>
                <p className="mt-1 text-sm text-mute">{dueLine(selectedStatus, vehicle.unit, distanceUnit)}</p>
                {!selectedStatus.lastDate ? (
                  <button
                    type="button"
                    onClick={() => openDateLog(selected)}
                    className="mt-2 min-h-11 rounded-full border border-brass/50 px-3 text-left text-sm text-brass"
                  >
                    No service date logged
                  </button>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => markDone(selected)} className="min-h-11 rounded-full bg-brass px-4 text-sm font-medium text-ink">
                Done
              </button>
              <button
                type="button"
                className="min-h-11 rounded-full border border-white/25 px-4 text-sm text-white"
                onClick={() => {
                  setEditingId(null);
                  setDraft({
                    ...emptyDraft(usage),
                    serviceId: selected.id,
                    service: selected.name,
                  });
                  setFormOpen(true);
                  setError("");
                }}
              >
                Log
              </button>
              {vehicle.rockauto ? (
                <a className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-sm text-white" href={vehicle.rockauto} target="_blank" rel="noreferrer">
                  Parts
                </a>
              ) : null}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-mute">Manufacturer interval</dt>
                <dd className="mt-1 text-white">{selected.intervalLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-mute">Last service</dt>
                <dd className="mt-1 text-white">
                  {showUsage(selectedStatus.last)}
                  {" · "}
                  {selectedStatus.lastDate ? (
                    formatLogDate(selectedStatus.lastDate)
                  ) : (
                    <button type="button" onClick={() => openDateLog(selected)} className="min-h-11 text-brass">
                      No service date logged
                    </button>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-mute">{vehicle.unit === "hours" ? "Hours left" : distanceUnit === "km" ? "Km left" : "Miles left"}</dt>
                <dd className="mt-1 text-white">
                  {selectedStatus.complete
                    ? "Complete"
                    : `${formatLeft(selectedStatus.milesLeft, vehicle.unit, distanceUnit)} ${selectedStatus.milesLeft >= 0 ? "left" : "over"}`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-mute">Months left</dt>
                <dd className="mt-1 text-white">
                  {selected.months || selected.firstMonths || selected.duePoints?.some((point) => point.months)
                    ? selectedStatus.lastDate
                      ? selectedStatus.monthsLeft === null
                        ? "—"
                        : `${Math.abs(selectedStatus.monthsLeft)} ${selectedStatus.monthsLeft >= 0 ? "left" : "over"}`
                      : (
                        <button type="button" onClick={() => openDateLog(selected)} className="min-h-11 text-brass">
                          No service date logged
                        </button>
                      )
                    : "No month limit"}
                </dd>
              </div>
            </dl>
            {selected.notes ? <p className="mt-3 text-xs text-mute">{selected.notes}</p> : null}
            {selectedStatus.complete ? (
              <p className="mt-2 text-xs text-mute">This first checkpoint is complete.</p>
            ) : (
              <p className="mt-2 text-xs text-mute">Next due at {showUsage(nextDueReading(selected, selectedStatus.last))}</p>
            )}
            {selectedLog ? (
              <p className="mt-1 text-xs text-mute">
                Last logged {formatLogDate(selectedLog.date)} at {showUsage(selectedLog.mileage)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-mute">No dated log yet. Last reading on file is {showUsage(selectedStatus.last)}.</p>
            )}
            <LinkedDocuments documents={serviceDocuments(documents, vehicle.id, selected.id)} onOpen={setOpenDocumentId} />
          </div>
        ) : null}
      </div>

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
                      {formatLogDate(log.date)} · {showUsage(log.mileage)}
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
        <p className="mb-3 font-label text-sm tracking-[0.18em] text-white uppercase">Care</p>
        {careNotes.length === 0 ? (
          <p className="text-sm text-mute">Every scheduled item on this rig is outside the due window at {showUsage(usage)}.</p>
        ) : (
          <ul className="space-y-2">
            {careNotes.map(({ service, status }) => (
              <li key={service.id}>
                <div className="w-full text-left text-sm text-mute">
                  <button type="button" onClick={() => setSelectedId(service.id)} className="w-full text-left">
                    <span className="text-white">{service.name}</span>
                    {" · "}
                    {status.tone === "due" ? "due now" : "due soon"}
                    {" at "}
                    {showUsage(usage)}
                    {status.milesLeft < 0 ? ` (${formatLeft(status.milesLeft, vehicle.unit, distanceUnit)} over)` : ""}.
                  </button>
                  {!status.lastDate ? (
                    <button type="button" onClick={() => openDateLog(service)} className="mt-1 min-h-11 text-brass">
                      No service date logged
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-mute">
          Each item uses this rig’s current reading, today’s date, the manufacturer interval, and the logs you add. A missing service date is left blank, so months are not counted from a guessed date.
        </p>
      </div>
    </section>
  );
}
