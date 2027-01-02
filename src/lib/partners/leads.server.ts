import { getSql } from "@/lib/db";
import { rateLimit } from "@/lib/commerce/clicks.server";

export type PartnerLeadInput = {
  shopName: string;
  contactName: string;
  email: string;
  phone: string;
  region: string;
  vehicles: string;
  message: string;
  honeypot: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePartnerLead(input: PartnerLeadInput): string | null {
  if (input.honeypot.trim()) return "rejected";
  if (input.shopName.trim().length < 2 || input.shopName.trim().length > 120) return "Shop name is required.";
  if (input.contactName.trim().length < 2 || input.contactName.trim().length > 120) return "Contact name is required.";
  if (!EMAIL.test(input.email.trim()) || input.email.length > 160) return "A valid email is required.";
  if (input.phone.trim().length > 40) return "Phone is too long.";
  if (input.region.trim().length > 80) return "Region is too long.";
  if (input.vehicles.trim().length > 160) return "Vehicle list is too long.";
  if (input.message.trim().length > 2000) return "Message is too long.";
  return null;
}

export async function storePartnerLead(input: PartnerLeadInput, ipKey: string): Promise<{ ok: boolean; error?: string }> {
  const invalid = validatePartnerLead(input);
  if (invalid === "rejected") return { ok: true };
  if (invalid) return { ok: false, error: invalid };
  if (!rateLimit(`lead:${ipKey}`, 5, 60 * 60 * 1000)) return { ok: false, error: "Please wait before sending another request." };

  const sql = await getSql();
  await sql`DELETE FROM partner_leads WHERE created_at < now() - interval '90 days'`;
  const id = crypto.randomUUID();
  await sql`
    INSERT INTO partner_leads (id, shop_name, contact_name, email, phone, region, vehicles, message)
    VALUES (
      ${id},
      ${input.shopName.trim()},
      ${input.contactName.trim()},
      ${input.email.trim()},
      ${input.phone.trim()},
      ${input.region.trim()},
      ${input.vehicles.trim()},
      ${input.message.trim()}
    )
  `;
  return { ok: true };
}

export async function listPartnerLeads() {
  const sql = await getSql();
  await sql`DELETE FROM partner_leads WHERE created_at < now() - interval '90 days'`;
  return sql<{
    id: string;
    shop_name: string;
    contact_name: string;
    email: string;
    phone: string;
    region: string;
    vehicles: string;
    message: string;
    created_at: string;
  }>`
    SELECT id, shop_name, contact_name, email, phone, region, vehicles, message, created_at::text as created_at
    FROM partner_leads
    ORDER BY created_at DESC
  `;
}
