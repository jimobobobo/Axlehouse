import { createFileRoute } from "@tanstack/react-router";
import { storePartnerLead, type PartnerLeadInput } from "@/lib/partners/leads.server";

export const Route = createFileRoute("/api/partners/lead")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        if (raw.length > 4096) return Response.json({ ok: false, error: "That request is too long." }, { status: 400 });
        let data: Partial<PartnerLeadInput> & { companyWebsite?: string };
        try {
          data = JSON.parse(raw) as Partial<PartnerLeadInput> & { companyWebsite?: string };
        } catch {
          return Response.json({ ok: false, error: "Could not send that request." }, { status: 400 });
        }
        const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
        const result = await storePartnerLead(
          {
            shopName: String(data.shopName ?? ""),
            contactName: String(data.contactName ?? ""),
            email: String(data.email ?? ""),
            phone: String(data.phone ?? ""),
            region: String(data.region ?? ""),
            vehicles: String(data.vehicles ?? ""),
            message: String(data.message ?? ""),
            honeypot: String(data.companyWebsite ?? data.honeypot ?? ""),
          },
          ip,
        );
        return Response.json(result, { status: result.ok ? 200 : 400 });
      },
    },
  },
});
