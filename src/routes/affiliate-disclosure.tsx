import { createFileRoute, Link } from "@tanstack/react-router";
import { AMAZON_DISCLOSURE, COMMISSION_DISCLOSURE } from "@/components/affiliate-disclosure";

export const Route = createFileRoute("/affiliate-disclosure")({
  component: DisclosurePage,
});

function DisclosurePage() {
  return (
    <main className="mx-auto min-h-screen max-w-lg space-y-4 bg-ink px-4 py-8 text-bone">
      <h1 className="font-display text-5xl text-white">Affiliate disclosure</h1>
      <p className="text-[13px] leading-5">{COMMISSION_DISCLOSURE}</p>
      <p className="text-sm text-mute">
        Axlehouse may earn a commission from some retailer links after a program is approved and turned on. Sponsored shop
        cards are labeled Sponsored. Commissions do not change fitment badges, organic sorting, ratings, or review
        summaries.
      </p>
      <p className="text-sm text-mute">{AMAZON_DISCLOSURE} This Amazon line appears next to Amazon offers only when Amazon is active.</p>
      <Link to="/" className="text-sm text-brass">
        Back to garage
      </Link>
    </main>
  );
}
