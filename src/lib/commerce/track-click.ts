const recent = new Map<string, number>();

export function trackSellerClick(productId: string, offerId: string, placement: string): void {
  const key = `${productId}:${offerId}:${placement}`;
  const now = Date.now();
  const last = recent.get(key) ?? 0;
  if (now - last < 2000) return;
  recent.set(key, now);

  const body = JSON.stringify({ productId, offerId, placement });
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "text/plain" });
      if (navigator.sendBeacon("/api/commerce/click", blob)) return;
    }
  } catch {
    // Tracking must never block navigation.
  }
  try {
    void fetch("/api/commerce/click", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    });
  } catch {
    // Ignore tracking failures.
  }
}
