import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/feature-your-shop")({
  component: FeatureYourShopPage,
});

function FeatureYourShopPage() {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setStatus("");
    try {
      const response = await fetch("/api/partners/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          shopName: form.get("shopName"),
          contactName: form.get("contactName"),
          email: form.get("email"),
          phone: form.get("phone"),
          region: form.get("region"),
          vehicles: form.get("vehicles"),
          message: form.get("message"),
          companyWebsite: form.get("companyWebsite"),
        }),
      });
      const body = (await response.json()) as { ok?: boolean; error?: string };
      setStatus(body.ok ? "Thanks. We'll reach out to set it up." : body.error || "Could not send that request.");
    } catch {
      setStatus("Could not send that request. Try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg space-y-4 bg-ink px-4 py-8 text-bone">
      <p className="font-label text-xs tracking-[0.18em] text-brass uppercase">Partners</p>
      <h1 className="font-display text-5xl text-white">Feature your shop</h1>
      <p className="text-sm text-mute">
        $49 for your first 30 days, then $99/month. Send us your details and we'll reach out to set it up. No payment is
        taken here.
      </p>
      <form onSubmit={onSubmit} className="space-y-3 rounded-3xl border border-white/15 bg-black/35 p-4" aria-label="Feature your shop">
        <label className="block text-xs text-mute">
          Shop name
          <input name="shopName" required className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Contact name
          <input name="contactName" required className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Email
          <input name="email" type="email" required className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Phone (optional)
          <input name="phone" className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Region
          <input name="region" className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Vehicles you service
          <input name="vehicles" placeholder="Tacoma, 4Runner" className="mt-1 min-h-11 w-full rounded-xl border border-white/25 bg-black/40 px-3 text-sm text-bone" />
        </label>
        <label className="block text-xs text-mute">
          Message
          <textarea name="message" rows={4} className="mt-1 w-full rounded-xl border border-white/25 bg-black/40 px-3 py-2 text-sm text-bone" />
        </label>
        <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
          <label>
            Company website
            <input name="companyWebsite" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button type="submit" disabled={pending} className="min-h-11 w-full rounded-full bg-brass text-sm font-medium text-ink">
          {pending ? "Sending…" : "Send request"}
        </button>
        {status ? <p className="text-sm text-brass">{status}</p> : null}
      </form>
      <Link to="/" className="text-sm text-brass">
        Back to garage
      </Link>
    </main>
  );
}
