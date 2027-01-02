import Stripe from "stripe";
import { getSql } from "@/lib/db";
import { billingReady, billingSettings, isProPrice } from "@/lib/billing/settings.server";

export type StripeLike = {
  customers: {
    create: (params: { metadata: { user_id: string } }, opts?: { idempotencyKey?: string }) => Promise<{ id: string }>;
  };
  checkout: {
    sessions: {
      create: (
        params: Record<string, unknown>,
        opts?: { idempotencyKey?: string },
      ) => Promise<{ id: string; url: string | null }>;
    };
  };
  billingPortal: {
    sessions: {
      create: (params: { customer: string; return_url: string }) => Promise<{ url: string }>;
    };
  };
  subscriptions: {
    retrieve: (id: string) => Promise<StripeSubscription>;
  };
  webhooks: {
    constructEvent: (payload: string, signature: string, secret: string) => StripeEvent;
  };
};

export type StripeSubscription = {
  id: string;
  status: string;
  customer: string;
  cancel_at_period_end: boolean;
  current_period_end?: number;
  items?: { data: { price?: { id?: string }; current_period_end?: number }[] };
  metadata?: { user_id?: string };
};

export type StripeEvent = {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
};

let stripeClient: StripeLike | null = null;

export function setStripeClientForTests(client: StripeLike | null): void {
  stripeClient = client;
}

export function getStripe(): StripeLike {
  if (stripeClient) return stripeClient;
  const settings = billingSettings();
  if (!settings.secretKey) throw new Error("Stripe is not configured");
  return new Stripe(settings.secretKey) as unknown as StripeLike;
}

function periodEndIso(subscription: StripeSubscription): string | null {
  const itemEnd = subscription.items?.data[0]?.current_period_end;
  const end = itemEnd ?? subscription.current_period_end;
  return end ? new Date(end * 1000).toISOString() : null;
}

function priceIdOf(subscription: StripeSubscription): string | null {
  return subscription.items?.data[0]?.price?.id ?? null;
}

export async function createProCheckout(userId: string, interval: "monthly" | "yearly"): Promise<{ url: string | null; comingSoon: boolean; portal?: boolean }> {
  if (!billingReady()) return { url: null, comingSoon: true };
  const settings = billingSettings();
  const stripe = getStripe();
  const sql = await getSql();
  const existing = await sql<{
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    status: string;
  }>`SELECT stripe_customer_id, stripe_subscription_id, status FROM billing_accounts WHERE user_id = ${userId}`;
  const row = existing[0];
  if (row?.stripe_customer_id && (row.status === "active" || row.status === "trialing")) {
    const portal = await stripe.billingPortal.sessions.create({
      customer: row.stripe_customer_id,
      return_url: `${settings.appOrigin}/pro`,
    });
    return { url: portal.url, comingSoon: false, portal: true };
  }

  let customerId = row?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create(
      { metadata: { user_id: userId } },
      { idempotencyKey: `customer:${userId}` },
    );
    customerId = customer.id;
    await sql`
      INSERT INTO billing_accounts (user_id, stripe_customer_id, status)
      VALUES (${userId}, ${customerId}, 'none')
      ON CONFLICT (user_id) DO UPDATE SET stripe_customer_id = ${customerId}, updated_at = now()
    `;
  }

  const price = interval === "yearly" ? settings.yearlyPriceId : settings.monthlyPriceId;
  const session = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      customer: customerId,
      client_reference_id: userId,
      success_url: `${settings.appOrigin}/pro?checkout=success`,
      cancel_url: `${settings.appOrigin}/pro?checkout=cancel`,
      line_items: [{ price, quantity: 1 }],
      subscription_data: { metadata: { user_id: userId } },
    },
    { idempotencyKey: `checkout:${userId}:${interval}` },
  );
  return { url: session.url, comingSoon: false };
}

export async function openBillingPortal(userId: string): Promise<{ url: string | null; comingSoon: boolean }> {
  if (!billingReady()) return { url: null, comingSoon: true };
  const settings = billingSettings();
  const sql = await getSql();
  const rows = await sql<{ stripe_customer_id: string | null }>`
    SELECT stripe_customer_id FROM billing_accounts WHERE user_id = ${userId}
  `;
  const customer = rows[0]?.stripe_customer_id;
  if (!customer) return { url: null, comingSoon: false };
  const portal = await getStripe().billingPortal.sessions.create({
    customer,
    return_url: `${settings.appOrigin}/pro`,
  });
  return { url: portal.url, comingSoon: false };
}

async function upsertFromSubscription(userId: string, subscription: StripeSubscription): Promise<void> {
  const priceId = priceIdOf(subscription);
  if (!isProPrice(priceId)) return;
  const sql = await getSql();
  const pastDueSince = subscription.status === "past_due" ? new Date().toISOString() : null;
  await sql`
    INSERT INTO billing_accounts (
      user_id, stripe_customer_id, stripe_subscription_id, stripe_price_id, status,
      current_period_end, cancel_at_period_end, past_due_since, updated_at
    ) VALUES (
      ${userId},
      ${subscription.customer},
      ${subscription.id},
      ${priceId},
      ${subscription.status},
      ${periodEndIso(subscription)},
      ${subscription.cancel_at_period_end},
      ${pastDueSince},
      now()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      stripe_customer_id = ${subscription.customer},
      stripe_subscription_id = ${subscription.id},
      stripe_price_id = ${priceId},
      status = ${subscription.status},
      current_period_end = ${periodEndIso(subscription)},
      cancel_at_period_end = ${subscription.cancel_at_period_end},
      past_due_since = CASE
        WHEN ${subscription.status} = 'past_due' THEN COALESCE(billing_accounts.past_due_since, now())
        ELSE NULL
      END,
      updated_at = now()
  `;
}

export async function handleStripeWebhook(rawBody: string, signature: string | null): Promise<{ status: number; body: string }> {
  const settings = billingSettings();
  if (!settings.webhookSecret) return { status: 503, body: "Billing is not configured" };
  if (!signature) return { status: 400, body: "Missing signature" };
  let event: StripeEvent;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, settings.webhookSecret);
  } catch {
    return { status: 400, body: "Invalid signature" };
  }

  const sql = await getSql();
  const seen = await sql<{ event_id: string }>`SELECT event_id FROM stripe_events WHERE event_id = ${event.id}`;
  if (seen[0]) return { status: 200, body: "duplicate" };

  try {
    const handled = new Set([
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "customer.subscription.created",
      "customer.subscription.updated",
      "customer.subscription.deleted",
      "invoice.paid",
      "invoice.payment_failed",
    ]);
    if (handled.has(event.type)) {
      const object = event.data.object;
      const subscriptionId =
        (typeof object.subscription === "string" && object.subscription) ||
        (typeof object.id === "string" && event.type.startsWith("customer.subscription") ? object.id : null);
      if (subscriptionId) {
        const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
        const userId =
          subscription.metadata?.user_id ||
          (typeof object.client_reference_id === "string" ? object.client_reference_id : "") ||
          "";
        if (userId) await upsertFromSubscription(userId, subscription);
      }
    }
    await sql`INSERT INTO stripe_events (event_id, event_type) VALUES (${event.id}, ${event.type})`;
    return { status: 200, body: "ok" };
  } catch (error) {
    console.error("[billing] webhook failed", error instanceof Error ? error.message : "error");
    return { status: 500, body: "retry" };
  }
}
