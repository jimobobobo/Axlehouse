import { Link } from "@tanstack/react-router";

export function ProPaywall({
  comingSoon,
  billingReady,
}: {
  comingSoon: boolean;
  billingReady: boolean;
}) {
  return (
    <main className="mx-auto min-h-screen max-w-lg space-y-4 bg-ink px-4 py-8 text-bone">
      <p className="font-label text-xs tracking-[0.18em] text-brass uppercase">Axlehouse Pro</p>
      <h1 className="font-display text-5xl text-white">Pro</h1>
      <p className="text-sm text-mute">
        $5.99/month or $49/year. Unlimited personal vehicles up to a fair-use cap of 20, 30 AI build renders per month,
        scheduled reminders, PDF maintenance reports, and account backup once those features are live.
      </p>
      <ul className="space-y-2 text-sm text-white">
        <li>Free keeps the garage, shopping links, and static build cards.</li>
        <li>Jimmy&apos;s existing five-vehicle garage stays available.</li>
        <li>Downgrading never deletes saved vehicles, parts, or maintenance history.</li>
      </ul>
      {comingSoon || !billingReady ? (
        <p className="rounded-2xl border border-brass/50 bg-black/35 px-4 py-3 text-sm text-brass">Pro is coming soon</p>
      ) : (
        <p className="text-sm text-mute">Checkout opens only after Stripe confirms payment. Visiting a success URL does not grant Pro.</p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled
          className="min-h-11 rounded-full border border-white/20 px-4 text-sm text-mute"
        >
          $5.99/month
        </button>
        <button
          type="button"
          disabled
          className="min-h-11 rounded-full border border-white/20 px-4 text-sm text-mute"
        >
          $49/year
        </button>
      </div>
      <p className="text-xs text-mute">Renews until canceled. Taxes may apply. No payment is collected while Pro is coming soon.</p>
      <div className="flex gap-4 text-sm text-brass">
        <Link to="/">Back to garage</Link>
        <a href="/affiliate-disclosure">Disclosure</a>
      </div>
    </main>
  );
}
