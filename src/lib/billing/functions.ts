import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { createProCheckout, openBillingPortal } from "@/lib/billing/stripe.server";
import { getEntitlements } from "@/lib/billing/entitlements.server";
import { billingReady } from "@/lib/billing/settings.server";

export const getProState = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const entitlements = await getEntitlements(context.userId);
    return { ...entitlements, billingReady: billingReady() };
  });

export const createProCheckoutFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { interval: "monthly" | "yearly" }) => {
    if (input.interval !== "monthly" && input.interval !== "yearly") {
      throw new Error("Invalid interval");
    }
    return input;
  })
  .handler(async ({ context, data }) => createProCheckout(context.userId, data.interval));

export const openBillingPortalFn = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => openBillingPortal(context.userId));
