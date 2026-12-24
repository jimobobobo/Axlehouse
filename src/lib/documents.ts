import { fleet } from "@/lib/fleet";
import { parseCost, todayIso } from "@/lib/logs";

export const GARAGE_ID = "axlehouse-lot";
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export type DocumentKind = "breakdown" | "invoice" | "receipt";

export type VehicleDocument = {
  id: string;
  garageId: string;
  vehicleId: string;
  kind: DocumentKind;
  date: string;
  shop: string;
  cost: number | null;
  serviceId: string | null;
  logId: string | null;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: number;
  updatedAt: number;
};

export type StoredDocument = VehicleDocument & {
  blob: Blob;
  previewBlob: Blob | null;
};

export type DocumentDraft = {
  kind: DocumentKind;
  date: string;
  shop: string;
  cost: string;
  serviceId: string;
  logId: string;
};

const DB_NAME = "axlehouse-documents";
const DB_VERSION = 1;
const STORE = "files";

const KINDS: DocumentKind[] = ["breakdown", "invoice", "receipt"];

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/heic",
  "image/heif",
  "image/heic-sequence",
  "image/heif-sequence",
  "application/pdf",
]);

export function emptyDocumentDraft(): DocumentDraft {
  return {
    kind: "invoice",
    date: todayIso(),
    shop: "",
    cost: "",
    serviceId: "",
    logId: "",
  };
}

export function draftFromDocument(doc: VehicleDocument): DocumentDraft {
  return {
    kind: doc.kind,
    date: doc.date,
    shop: doc.shop,
    cost: doc.cost === null ? "" : String(doc.cost),
    serviceId: doc.serviceId ?? "",
    logId: doc.logId ?? "",
  };
}

export function kindLabel(kind: DocumentKind): string {
  if (kind === "breakdown") return "Shop breakdown sheet";
  if (kind === "invoice") return "Invoice";
  return "Receipt";
}

export function isDocumentKind(value: string): value is DocumentKind {
  return KINDS.includes(value as DocumentKind);
}

export function fileExtension(name: string): string {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] ?? "";
}

export function normalizeMime(file: { name: string; type: string }): string {
  const type = file.type.trim().toLowerCase();
  if (type === "image/jpg") return "image/jpeg";
  if (type) return type;
  const ext = fileExtension(file.name);
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "heic") return "image/heic";
  if (ext === "heif") return "image/heif";
  if (ext === "pdf") return "application/pdf";
  return "";
}

export function isHeicMime(mime: string, fileName = ""): boolean {
  const type = mime.toLowerCase();
  if (type.includes("heic") || type.includes("heif")) return true;
  const ext = fileExtension(fileName);
  return ext === "heic" || ext === "heif";
}

export function isPdfMime(mime: string, fileName = ""): boolean {
  return mime === "application/pdf" || fileExtension(fileName) === "pdf";
}

export function isImageMime(mime: string, fileName = ""): boolean {
  if (isPdfMime(mime, fileName)) return false;
  if (mime === "image/jpeg" || mime === "image/jpg" || mime === "image/png") return true;
  if (isHeicMime(mime, fileName)) return true;
  const ext = fileExtension(fileName);
  return ext === "jpg" || ext === "jpeg" || ext === "png";
}

export function isAllowedDocument(file: { name: string; type: string; size: number }): string | null {
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_DOCUMENT_BYTES) return "Keep each file under 20 MB.";
  const mime = normalizeMime(file);
  if (isPdfMime(mime, file.name) || isImageMime(mime, file.name) || ALLOWED_MIME.has(mime)) return null;
  return "Use a JPG, PNG, HEIC photo, or a PDF.";
}

export function newDocumentId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function documentsForVehicle(docs: VehicleDocument[], vehicleId: string, garageId = GARAGE_ID): VehicleDocument[] {
  return docs
    .filter((doc) => doc.garageId === garageId && doc.vehicleId === vehicleId)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.createdAt !== b.createdAt) return b.createdAt - a.createdAt;
      return a.id < b.id ? 1 : -1;
    });
}

export function documentsForService(docs: VehicleDocument[], vehicleId: string, serviceId: string): VehicleDocument[] {
  return documentsForVehicle(docs, vehicleId).filter((doc) => doc.serviceId === serviceId);
}

export function documentsForLog(docs: VehicleDocument[], vehicleId: string, logId: string): VehicleDocument[] {
  return documentsForVehicle(docs, vehicleId).filter((doc) => doc.logId === logId);
}

export function serviceDocuments<T extends VehicleDocument>(docs: T[], vehicleId: string, serviceId: string): T[] {
  return documentsForService(docs, vehicleId, serviceId) as T[];
}

export function logDocuments<T extends VehicleDocument>(docs: T[], vehicleId: string, logId: string): T[] {
  return documentsForLog(docs, vehicleId, logId) as T[];
}

export function parseDocumentMeta(raw: unknown): VehicleDocument | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Partial<StoredDocument>;
  if (typeof row.id !== "string" || typeof row.vehicleId !== "string") return null;
  if (row.garageId !== GARAGE_ID) return null;
  if (!fleet.some((vehicle) => vehicle.id === row.vehicleId)) return null;
  if (typeof row.kind !== "string" || !isDocumentKind(row.kind)) return null;
  if (typeof row.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) return null;
  if (typeof row.shop !== "string" || !row.shop.trim()) return null;
  if (typeof row.fileName !== "string" || !row.fileName.trim()) return null;
  if (typeof row.mimeType !== "string") return null;
  const cost = row.cost === null || row.cost === undefined ? null : Number(row.cost);
  return {
    id: row.id,
    garageId: GARAGE_ID,
    vehicleId: row.vehicleId,
    kind: row.kind,
    date: row.date,
    shop: row.shop.trim(),
    cost: cost !== null && Number.isFinite(cost) && cost >= 0 ? cost : null,
    serviceId: typeof row.serviceId === "string" && row.serviceId ? row.serviceId : null,
    logId: typeof row.logId === "string" && row.logId ? row.logId : null,
    fileName: row.fileName.trim(),
    mimeType: row.mimeType,
    size: typeof row.size === "number" && Number.isFinite(row.size) ? row.size : 0,
    createdAt: typeof row.createdAt === "number" ? row.createdAt : 0,
    updatedAt: typeof row.updatedAt === "number" ? row.updatedAt : 0,
  };
}

export function buildDocumentMeta(
  vehicleId: string,
  draft: DocumentDraft,
  file: { name: string; type: string; size: number },
  existing?: VehicleDocument,
): VehicleDocument | null {
  if (!fleet.some((vehicle) => vehicle.id === vehicleId)) return null;
  if (!isDocumentKind(draft.kind)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return null;
  const shop = draft.shop.trim();
  if (!shop) return null;
  const cost = parseCost(draft.cost);
  if (cost === undefined) return null;
  const mimeType = existing?.mimeType ?? normalizeMime(file);
  const fileName = existing?.fileName ?? file.name.trim();
  if (!fileName) return null;
  const now = Date.now();
  return {
    id: existing?.id ?? newDocumentId(),
    garageId: GARAGE_ID,
    vehicleId,
    kind: draft.kind,
    date: draft.date,
    shop,
    cost,
    serviceId: draft.serviceId || null,
    logId: draft.logId || null,
    fileName,
    mimeType,
    size: existing?.size ?? file.size,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("garageId", "garageId", { unique: false });
        store.createIndex("vehicleId", "vehicleId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open document storage."));
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Document storage request failed."));
  });
}

export async function listStoredDocuments(garageId = GARAGE_ID): Promise<StoredDocument[]> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const rows = await requestToPromise(store.getAll());
    const docs: StoredDocument[] = [];
    for (const row of rows) {
      const meta = parseDocumentMeta(row);
      if (!meta || meta.garageId !== garageId) continue;
      const blob = (row as StoredDocument).blob;
      if (!(blob instanceof Blob)) continue;
      const preview = (row as StoredDocument).previewBlob;
      docs.push({
        ...meta,
        blob,
        previewBlob: preview instanceof Blob ? preview : null,
      });
    }
    return docs;
  } finally {
    db.close();
  }
}

export async function putStoredDocument(doc: StoredDocument): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    await requestToPromise(tx.objectStore(STORE).put(doc));
  } finally {
    db.close();
  }
}

export async function deleteStoredDocument(id: string): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    await requestToPromise(tx.objectStore(STORE).delete(id));
  } finally {
    db.close();
  }
}

export async function unlinkLogFromDocuments(logId: string): Promise<StoredDocument[]> {
  const docs = await listStoredDocuments();
  const next: StoredDocument[] = [];
  for (const doc of docs) {
    if (doc.logId !== logId) {
      next.push(doc);
      continue;
    }
    const updated = { ...doc, logId: null, updatedAt: Date.now() };
    await putStoredDocument(updated);
    next.push(updated);
  }
  return next;
}

function decodeImage(blob: Blob): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image.naturalWidth > 0 && image.naturalHeight > 0);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    image.src = url;
  });
}

async function convertHeicToJpeg(blob: Blob): Promise<Blob> {
  const heic2any = (await import("heic2any")).default;
  const result = await heic2any({ blob, toType: "image/jpeg", quality: 0.86 });
  const converted = Array.isArray(result) ? result[0] : result;
  if (!(converted instanceof Blob)) throw new Error("HEIC conversion returned no image.");
  return converted;
}

export async function preparePreview(file: Blob, mimeType: string, fileName: string): Promise<Blob | null> {
  if (isPdfMime(mimeType, fileName)) return null;
  if (await decodeImage(file)) return file;
  if (!isHeicMime(mimeType, fileName)) return null;
  try {
    const jpeg = await convertHeicToJpeg(file);
    if (await decodeImage(jpeg)) return jpeg;
  } catch {
    return null;
  }
  return null;
}

export function displayBlob(doc: StoredDocument): Blob | null {
  if (doc.previewBlob) return doc.previewBlob;
  if (isPdfMime(doc.mimeType, doc.fileName)) return doc.blob;
  if (isHeicMime(doc.mimeType, doc.fileName)) return null;
  return doc.blob;
}
