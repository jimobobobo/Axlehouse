import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { isAdminUser } from "@/lib/commerce/admin.server";
import { csvCell, loadClickReport } from "@/lib/commerce/clicks.server";
import { listPartnerLeads } from "@/lib/partners/leads.server";

export const getSellerClickReport = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    if (!isAdminUser(context.userId)) {
      throw new Error("Forbidden");
    }
    const last7 = await loadClickReport(7);
    const last30 = await loadClickReport(30);
    return { last7, last30 };
  });

export const getSellerClickCsv = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    if (!isAdminUser(context.userId)) {
      throw new Error("Forbidden");
    }
    const report = await loadClickReport(30);
    const header = "day,product_id,offer_id,program_id,seller_host,placement,is_affiliate,clicks";
    const lines = report.rows.map((row) =>
      [
        csvCell(row.day),
        csvCell(row.product_id),
        csvCell(row.offer_id),
        csvCell(row.program_id),
        csvCell(row.seller_host),
        csvCell(row.placement),
        csvCell(String(row.is_affiliate)),
        csvCell(String(row.clicks)),
      ].join(","),
    );
    return { csv: [header, ...lines].join("\n"), durable: report.durable };
  });

export const getPartnerLeads = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    if (!isAdminUser(context.userId)) {
      throw new Error("Forbidden");
    }
    return listPartnerLeads();
  });
