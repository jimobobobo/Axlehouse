import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { getSellerClickCsv, getSellerClickReport } from "@/lib/commerce/admin-functions";

export const Route = createFileRoute("/admin/clicks")({
  component: AdminClicksPage,
});

function AdminClicksPage() {
  const [error, setError] = useState("");
  const [rows, setRows] = useState<
    { day: string; product_id: string; seller_host: string; placement: string; is_affiliate: boolean; clicks: number }[]
  >([]);
  const [durable, setDurable] = useState(true);

  useEffect(() => {
    void getSellerClickReport()
      .then((report) => {
        setRows(report.last30.rows);
        setDurable(report.last30.durable);
      })
      .catch(() => setError("Admin only."));
  }, []);

  async function download() {
    const file = await getSellerClickCsv();
    const blob = new Blob([file.csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "axlehouse-clicks.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-4 bg-ink px-4 py-8 text-bone">
      <h1 className="font-display text-4xl text-white">Seller clicks</h1>
      <p className="text-sm text-mute">Clicks are not sales. Reconcile weekly against affiliate network reports.</p>
      {!durable ? <p className="text-sm text-amber">Preview counts are not durable. DATABASE_URL is not set.</p> : null}
      {error ? <p className="text-sm text-amber">{error}</p> : null}
      <button type="button" onClick={() => void download()} className="min-h-11 rounded-full border border-white/30 px-4 text-sm">
        Download CSV
      </button>
      <ul className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={`${row.day}-${row.product_id}-${row.seller_host}-${row.placement}-${row.is_affiliate}`} className="rounded-2xl border border-white/10 p-3">
            {row.day} · {row.product_id} · {row.seller_host} · {row.placement} · {row.is_affiliate ? "affiliate" : "plain"} · {row.clicks}
          </li>
        ))}
      </ul>
      <Link to="/" className="text-sm text-brass">
        Back to garage
      </Link>
    </main>
  );
}
