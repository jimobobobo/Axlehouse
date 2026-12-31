import { useEffect, useState } from "react";
import {
  deleteStoredDocument,
  listStoredDocuments,
  putStoredDocument,
  unlinkLogFromDocuments,
  type StoredDocument,
} from "@/lib/documents";

export function useVehicleDocuments() {
  const [documents, setDocuments] = useState<StoredDocument[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    listStoredDocuments()
      .then((rows) => {
        if (!cancelled) {
          setDocuments(rows);
          setReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Documents could not be loaded from this device.");
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(doc: StoredDocument) {
    await putStoredDocument(doc);
    setDocuments((current) => {
      const exists = current.some((item) => item.id === doc.id);
      return exists ? current.map((item) => (item.id === doc.id ? doc : item)) : [...current, doc];
    });
  }

  async function remove(id: string) {
    await deleteStoredDocument(id);
    setDocuments((current) => current.filter((item) => item.id !== id));
  }

  async function unlinkLog(logId: string) {
    const next = await unlinkLogFromDocuments(logId);
    setDocuments(next);
  }

  return { documents, ready, loadError, save, remove, unlinkLog };
}
