import { getSql } from "@/lib/db";
import { isAdminUser } from "@/lib/commerce/admin.server";
import { billingReady } from "@/lib/billing/settings.server";

export type Entitlements = {
  pro: boolean;
  billingReady: boolean;
  comingSoon: boolean;
  status: string;
};

const PRO_STATUSES = new Set(["active", "trialing"]);

export async function getEntitlements(userId: string): Promise<Entitlements> {
  const ready = billingReady();
  if (isAdminUser(userId)) {
    return { pro: true, billingReady: ready, comingSoon: !ready, status: "admin" };
  }
  if (!ready) {
    return { pro: false, billingReady: false, comingSoon: true, status: "coming_soon" };
  }
  try {
    const sql = await getSql();
    const rows = await sql<{
      status: string;
      current_period_end: string | null;
      cancel_at_period_end: boolean;
      past_due_since: string | null;
    }>`
      SELECT status, current_period_end::text as current_period_end, cancel_at_period_end, past_due_since::text as past_due_since
      FROM billing_accounts
      WHERE user_id = ${userId}
    `;
    const row = rows[0];
    if (!row) return { pro: false, billingReady: true, comingSoon: false, status: "none" };
    if (PRO_STATUSES.has(row.status)) {
      return { pro: true, billingReady: true, comingSoon: false, status: row.status };
    }
    if (row.status === "past_due" && row.past_due_since) {
      const started = Date.parse(row.past_due_since);
      if (Number.isFinite(started) && Date.now() - started <= 3 * 24 * 60 * 60 * 1000) {
        return { pro: true, billingReady: true, comingSoon: false, status: "past_due_grace" };
      }
    }
    if (row.cancel_at_period_end && row.current_period_end && Date.parse(row.current_period_end) > Date.now()) {
      return { pro: true, billingReady: true, comingSoon: false, status: row.status };
    }
    return { pro: false, billingReady: true, comingSoon: false, status: row.status };
  } catch {
    return { pro: false, billingReady: ready, comingSoon: !ready, status: "unavailable" };
  }
}
