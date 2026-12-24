import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Camera, FileText, Image as ImageIcon, Paperclip, Pencil, Trash2, Upload, X } from "lucide-react";
import type { Vehicle } from "@/lib/fleet";
import { formatCost, formatLogDate, logsForVehicle, matchService, type MaintenanceLog } from "@/lib/logs";
import {
  buildDocumentMeta,
  displayBlob,
  documentsForVehicle,
  draftFromDocument,
  emptyDocumentDraft,
  isAllowedDocument,
  isHeicMime,
  isPdfMime,
  kindLabel,
  normalizeMime,
  preparePreview,
  type DocumentDraft,
  type DocumentKind,
  type StoredDocument,
  type VehicleDocument,
} from "@/lib/documents";

const ACCEPT = "image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif,application/pdf,.pdf";

function useObjectUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function LinkedDocuments({
  documents,
  onOpen,
}: {
  documents: StoredDocument[];
  onOpen: (id: string) => void;
}) {
  if (documents.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {documents.map((doc) => (
        <li key={doc.id}>
          <button
            type="button"
            onClick={() => onOpen(doc.id)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-black/30 px-3 text-xs text-white"
          >
            <Paperclip className="size-3.5" />
            <span className="max-w-40 truncate">
              {kindLabel(doc.kind)} · {doc.shop}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function VehicleDocuments({
  vehicle,
  logs,
  documents,
  loadError,
  accent,
  onSave,
  onDelete,
  onApplyLogCost,
  openId,
  onOpenHandled,
}: {
  vehicle: Vehicle;
  logs: MaintenanceLog[];
  documents: StoredDocument[];
  loadError: string;
  accent: string;
  onSave: (doc: StoredDocument) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onApplyLogCost: (logId: string, cost: number) => void;
  openId: string | null;
  onOpenHandled: () => void;
}) {
  const vehicleDocs = useMemo(() => documentsForVehicle(documents, vehicle.id) as StoredDocument[], [documents, vehicle.id]);
  const vehicleLogs = logsForVehicle(logs, vehicle.id);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DocumentDraft>(() => emptyDocumentDraft());
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormOpen(false);
    setEditingId(null);
    setDraft(emptyDocumentDraft());
    setFile(null);
    setError("");
    setPendingDelete(null);
    setViewerId(null);
  }, [vehicle.id]);

  useEffect(() => {
    if (!openId) return;
    setViewerId(openId);
    onOpenHandled();
  }, [openId, onOpenHandled]);

  const viewing = vehicleDocs.find((doc) => doc.id === viewerId) ?? documents.find((doc) => doc.id === viewerId) ?? null;

  function openNew() {
    setEditingId(null);
    setDraft(emptyDocumentDraft());
    setFile(null);
    setFormOpen(true);
    setError("");
  }

  function openEdit(doc: StoredDocument) {
    setEditingId(doc.id);
    setDraft(draftFromDocument(doc));
    setFile(null);
    setFormOpen(true);
    setError("");
    setPendingDelete(null);
    setViewerId(null);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setDraft(emptyDocumentDraft());
    setFile(null);
    setError("");
  }

  function takeFile(next: File | null) {
    if (!next) return;
    const problem = isAllowedDocument(next);
    if (problem) {
      setError(problem);
      setFile(null);
      return;
    }
    setFile(next);
    setError("");
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const existing = editingId ? vehicleDocs.find((doc) => doc.id === editingId) : undefined;
    if (!existing && !file) {
      setError("Choose a photo or PDF first.");
      return;
    }
    const source = file ?? existing;
    if (!source) return;
    const meta = buildDocumentMeta(
      vehicle.id,
      draft,
      { name: file?.name ?? existing!.fileName, type: file?.type ?? existing!.mimeType, size: file?.size ?? existing!.size },
      existing,
    );
    if (!meta) {
      setError("Add the document type, date, and shop name. Cost can stay blank.");
      return;
    }
    if (meta.logId && !vehicleLogs.some((log) => log.id === meta.logId)) {
      setError("That service log is not on this vehicle.");
      return;
    }
    if (meta.serviceId && !vehicle.services.some((service) => service.id === meta.serviceId)) {
      setError("That maintenance item is not on this vehicle.");
      return;
    }
    setSaving(true);
    try {
      const blob = file ?? existing!.blob;
      const mimeType = file ? normalizeMime(file) : existing!.mimeType;
      const fileName = file ? file.name : existing!.fileName;
      const previewBlob = file ? await preparePreview(blob, mimeType, fileName) : existing!.previewBlob;
      const stored: StoredDocument = {
        ...meta,
        mimeType,
        fileName,
        size: blob.size,
        blob,
        previewBlob,
      };
      await onSave(stored);
      if (stored.logId && stored.cost !== null) onApplyLogCost(stored.logId, stored.cost);
      closeForm();
    } catch {
      setError("The document could not be saved on this device.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-3xl border border-white/15 bg-black/35 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="font-label text-sm tracking-[0.18em] text-white uppercase">Shop documents</p>
        <button type="button" onClick={openNew} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brass px-4 text-sm font-medium text-ink">
          <Upload className="size-4" />
          Upload document
        </button>
      </div>
      <p className="mb-3 text-sm text-mute">
        Keep breakdown sheets, invoices, and receipts for this {vehicle.short} on this device. Photos and PDFs stay in this garage and are not uploaded anywhere.
      </p>
      {loadError ? <p className="mb-3 text-sm text-amber">{loadError}</p> : null}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        aria-label="Take a photo of a shop document"
        onChange={(event) => {
          takeFile(event.target.files?.[0] ?? null);
          event.target.value = "";
        }}
      />
      <input
        ref={pickerRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label="Choose a shop document file"
        onChange={(event) => {
          takeFile(event.target.files?.[0] ?? null);
          event.target.value = "";
        }}
      />

      {formOpen ? (
        <form onSubmit={submit} className="mb-4 space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3" aria-label={editingId ? "Edit shop document" : "Upload shop document"}>
          <p className={"font-label text-xs tracking-[0.16em] uppercase " + accent}>{editingId ? "Edit document" : "New document"}</p>
          {editingId ? null : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white"
              >
                <Camera className="size-4" />
                Camera
              </button>
              <button
                type="button"
                onClick={() => pickerRef.current?.click()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white"
              >
                <ImageIcon className="size-4" />
                Photo or PDF
              </button>
            </div>
          )}
          <p className="text-xs text-mute">
            {file ? `Selected ${file.name}` : editingId ? "The saved file stays unless you delete this document." : "JPG, PNG, HEIC, or PDF. HEIC photos are converted for display when the browser cannot show them."}
          </p>
          <label className="block text-xs text-mute" htmlFor="doc-kind">
            Document type
            <select
              id="doc-kind"
              value={draft.kind}
              onChange={(event) => setDraft((current) => ({ ...current, kind: event.target.value as DocumentKind }))}
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            >
              <option value="breakdown">Shop breakdown sheet</option>
              <option value="invoice">Invoice</option>
              <option value="receipt">Receipt</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-mute" htmlFor="doc-date">
              Date
              <input
                id="doc-date"
                type="date"
                value={draft.date}
                onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
              />
            </label>
            <label className="block text-xs text-mute" htmlFor="doc-cost">
              Cost (optional)
              <input
                id="doc-cost"
                inputMode="decimal"
                value={draft.cost}
                onChange={(event) => setDraft((current) => ({ ...current, cost: event.target.value }))}
                placeholder="0.00"
                className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
              />
            </label>
          </div>
          <label className="block text-xs text-mute" htmlFor="doc-shop">
            Shop name
            <input
              id="doc-shop"
              value={draft.shop}
              onChange={(event) => setDraft((current) => ({ ...current, shop: event.target.value }))}
              placeholder="Shop or parts counter"
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            />
          </label>
          <label className="block text-xs text-mute" htmlFor="doc-service">
            Maintenance item (optional)
            <select
              id="doc-service"
              value={draft.serviceId}
              onChange={(event) => setDraft((current) => ({ ...current, serviceId: event.target.value }))}
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            >
              <option value="">Not linked to an item</option>
              {vehicle.services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-mute" htmlFor="doc-log">
            Service log (optional)
            <select
              id="doc-log"
              value={draft.logId}
              onChange={(event) => {
                const logId = event.target.value;
                const log = vehicleLogs.find((item) => item.id === logId);
                const matched = log ? matchService(vehicle, log.serviceId, log.service) : undefined;
                setDraft((current) => ({
                  ...current,
                  logId,
                  serviceId: current.serviceId || matched?.id || "",
                }));
              }}
              className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone outline-none"
            >
              <option value="">Not linked to a log</option>
              {vehicleLogs.map((log) => (
                <option key={log.id} value={log.id}>
                  {log.service} · {formatLogDate(log.date)}
                </option>
              ))}
            </select>
          </label>
          {error ? <p className="text-sm text-amber">{error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="min-h-11 flex-1 rounded-full bg-brass px-4 text-sm font-medium text-ink disabled:opacity-60">
              {saving ? "Saving…" : editingId ? "Save changes" : "Save document"}
            </button>
            <button type="button" onClick={closeForm} className="min-h-11 rounded-full border border-white/30 px-4 text-sm text-white">
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {vehicleDocs.length === 0 ? (
        <p className="text-sm text-mute">No shop documents for this rig yet. Upload a breakdown sheet, invoice, or receipt.</p>
      ) : (
        <ul className="space-y-2">
          {vehicleDocs.map((doc) => (
            <li key={doc.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <button type="button" onClick={() => setViewerId(doc.id)} className="flex w-full items-start gap-3 text-left">
                <DocumentThumb doc={doc} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-white">{kindLabel(doc.kind)}</span>
                  <span className="block text-xs text-mute">
                    {doc.shop} · {formatLogDate(doc.date)}
                    {doc.cost !== null ? ` · ${formatCost(doc.cost)}` : ""}
                  </span>
                  <span className="mt-1 block truncate text-xs text-mute">{doc.fileName}</span>
                  <LinkLine vehicle={vehicle} logs={vehicleLogs} doc={doc} />
                </span>
              </button>
              {pendingDelete === doc.id ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void onDelete(doc.id);
                      setPendingDelete(null);
                      if (viewerId === doc.id) setViewerId(null);
                      if (editingId === doc.id) closeForm();
                    }}
                    className="min-h-11 flex-1 rounded-full bg-amber px-3 text-sm font-medium text-ink"
                  >
                    Delete this document
                  </button>
                  <button type="button" onClick={() => setPendingDelete(null)} className="min-h-11 rounded-full border border-white/30 px-3 text-sm text-white">
                    Keep
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => openEdit(doc)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white">
                    <Pencil className="size-3.5" />
                    Edit
                  </button>
                  <button type="button" onClick={() => setPendingDelete(doc.id)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-3 text-sm text-white">
                    <Trash2 className="size-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {viewing ? (
        <DocumentViewer
          doc={viewing}
          vehicle={vehicle}
          logs={vehicleLogs}
          onClose={() => setViewerId(null)}
          onEdit={() => openEdit(viewing)}
        />
      ) : null}
    </div>
  );
}

function LinkLine({ vehicle, logs, doc }: { vehicle: Vehicle; logs: MaintenanceLog[]; doc: VehicleDocument }) {
  const service = doc.serviceId ? vehicle.services.find((item) => item.id === doc.serviceId) : undefined;
  const log = doc.logId ? logs.find((item) => item.id === doc.logId) : undefined;
  if (!service && !log) return null;
  return (
    <span className="mt-1 block text-xs text-mute">
      {service ? `Linked to ${service.name}` : ""}
      {service && log ? " · " : ""}
      {log ? `Log ${formatLogDate(log.date)}` : ""}
    </span>
  );
}

function DocumentThumb({ doc }: { doc: StoredDocument }) {
  const blob = isPdfMime(doc.mimeType, doc.fileName) ? null : displayBlob(doc);
  const url = useObjectUrl(blob);
  if (isPdfMime(doc.mimeType, doc.fileName) || !url) {
    return (
      <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-white/15 bg-black/40 text-brass">
        {isPdfMime(doc.mimeType, doc.fileName) ? <FileText className="size-6" /> : <ImageIcon className="size-6" />}
      </span>
    );
  }
  return <img src={url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />;
}

function DocumentViewer({
  doc,
  vehicle,
  logs,
  onClose,
  onEdit,
}: {
  doc: StoredDocument;
  vehicle: Vehicle;
  logs: MaintenanceLog[];
  onClose: () => void;
  onEdit: () => void;
}) {
  const shown = displayBlob(doc);
  const url = useObjectUrl(shown ?? doc.blob);
  const pdf = isPdfMime(doc.mimeType, doc.fileName);
  const heicFallback = isHeicMime(doc.mimeType, doc.fileName) && !doc.previewBlob;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/80 p-3 sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-[#120e0c]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label={kindLabel(doc.kind)}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm text-white">{kindLabel(doc.kind)}</p>
            <p className="text-xs text-mute">
              {doc.shop} · {formatLogDate(doc.date)}
              {doc.cost !== null ? ` · ${formatCost(doc.cost)}` : ""}
            </p>
            <LinkLine vehicle={vehicle} logs={logs} doc={doc} />
          </div>
          <button type="button" onClick={onClose} aria-label="Close document" className="grid size-11 place-items-center rounded-full border border-white/25 text-white">
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto bg-black/40 p-3">
          {pdf && url ? (
            <iframe title={doc.fileName} src={url} className="h-[70dvh] w-full rounded-2xl bg-white" />
          ) : url && shown ? (
            <img src={url} alt={doc.fileName} className="mx-auto max-h-[70dvh] w-auto max-w-full rounded-2xl object-contain" />
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-sm text-mute">
              {heicFallback
                ? "This HEIC photo is saved on this device, but this browser cannot display it. Open the original file, or upload a JPG or PNG copy."
                : "This file is saved, but it cannot be previewed here."}
              {url ? (
                <a className="mt-3 inline-flex min-h-11 items-center text-brass" href={url} download={doc.fileName}>
                  Download original
                </a>
              ) : null}
            </div>
          )}
        </div>
        <div className="flex gap-2 border-t border-white/10 px-4 py-3">
          <button type="button" onClick={onEdit} className="min-h-11 flex-1 rounded-full bg-brass px-4 text-sm font-medium text-ink">
            Edit details
          </button>
          {url ? (
            <a href={url} download={doc.fileName} className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 text-sm text-white">
              Download
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
