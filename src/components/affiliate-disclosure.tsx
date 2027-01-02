export const COMMISSION_DISCLOSURE =
  "We may earn a commission if you buy through some of these links, at no extra cost to you.";
export const AMAZON_DISCLOSURE = "As an Amazon Associate I earn from qualifying purchases.";

export function AffiliateDisclosure({
  show,
  amazon = false,
}: {
  show: boolean;
  amazon?: boolean;
}) {
  if (!show) return null;
  return (
    <div className="rounded-2xl border border-white/15 bg-black/35 px-3 py-2 text-[13px] leading-5 text-bone" role="note">
      <p>{COMMISSION_DISCLOSURE}</p>
      {amazon ? <p className="mt-1">{AMAZON_DISCLOSURE}</p> : null}
    </div>
  );
}
