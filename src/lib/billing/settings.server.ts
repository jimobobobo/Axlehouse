import { env } from "@/lib/env.server";
import { FEATURE_FLAGS } from "@/lib/commerce/flags";

export type BillingSettings = {
  enabled: boolean;
  secretKey: string;
  webhookSecret: string;
  monthlyPriceId: string;
  yearlyPriceId: string;
  appOrigin: string;
  paymentLinkMonthly: string;
  paymentLinkYearly: string;
};

export function billingSettings(): BillingSettings {
  return {
    enabled: FEATURE_FLAGS.billing || env("BILLING_ENABLED") === "true",
    secretKey: env("STRIPE_SECRET_KEY") ?? "",
    webhookSecret: env("STRIPE_WEBHOOK_SECRET") ?? "",
    monthlyPriceId: env("STRIPE_PRICE_PRO_MONTHLY") ?? "",
    yearlyPriceId: env("STRIPE_PRICE_PRO_YEARLY") ?? "",
    appOrigin: env("AXLEHOUSE_APP_ORIGIN") ?? "",
    paymentLinkMonthly: env("STRIPE_LINK_PRO_MONTHLY") ?? "",
    paymentLinkYearly: env("STRIPE_LINK_PRO_YEARLY") ?? "",
  };
}

export function billingReady(settings = billingSettings()): boolean {
  return Boolean(
    settings.enabled &&
      settings.secretKey &&
      settings.webhookSecret &&
      settings.monthlyPriceId &&
      settings.yearlyPriceId &&
      settings.appOrigin,
  );
}

export function isProPrice(priceId: string | null | undefined, settings = billingSettings()): boolean {
  if (!priceId) return false;
  return priceId === settings.monthlyPriceId || priceId === settings.yearlyPriceId;
}
