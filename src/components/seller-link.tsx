import { AFFILIATE_CONFIG, type AffiliateConfig } from "@/lib/affiliate/config";
import { resolveOffer, sellerDisplayName, type Placement } from "@/lib/affiliate/links";
import type { CatalogProduct, SellerOffer } from "@/lib/accessory-catalog";
import { trackSellerClick } from "@/lib/commerce/track-click";

export function SellerLink({
  product,
  offer,
  placement,
  config = AFFILIATE_CONFIG,
  label,
  className,
}: {
  product: CatalogProduct | null;
  offer: SellerOffer;
  placement: Placement;
  config?: AffiliateConfig;
  label?: string;
  className?: string;
}) {
  const resolved = resolveOffer(product, offer, placement, config);
  if (!resolved.href) return null;
  const seller = sellerDisplayName(offer.url, offer.seller && offer.seller.includes(".") ? undefined : offer.seller);
  const text =
    label ??
    (offer.kind === "search"
      ? `Search ${seller}`
      : offer.id === "primary"
        ? `Shop at ${seller}`
        : `Also at ${seller}`);

  function track() {
    if (!product) {
      trackSellerClick("maintenance", offer.id, placement);
      return;
    }
    trackSellerClick(product.id, offer.id, placement);
  }

  return (
    <a
      href={resolved.href}
      target="_blank"
      rel={resolved.isAffiliate ? "sponsored nofollow noopener" : "noopener"}
      referrerPolicy="strict-origin"
      onClick={track}
      onAuxClick={(event) => {
        if (event.button === 1) track();
      }}
      className={
        className ??
        "inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 text-sm text-white"
      }
    >
      {text}
      {offer.priceUsd != null && offer.checkedOn ? (
        <span className="ml-2 text-xs text-mute">
          ${offer.priceUsd.toFixed(2)} · checked {offer.checkedOn}
        </span>
      ) : null}
    </a>
  );
}
