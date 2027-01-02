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
        Some links may earn Axlehouse a commission if you buy through them. Sponsored shop cards are labeled Sponsored.
        Commissions do not change which parts are marked as fitting, how parts are sorted, ratings, or review summaries.
      </p>
      <p className="text-sm text-mute">If Amazon links are on the page, you will also see: {AMAZON_DISCLOSURE}</p>
      <Link to="/" className="text-sm text-brass">
        Back to garage
      </Link>
    </main>
  );
}
