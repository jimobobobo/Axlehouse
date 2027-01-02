import { createFileRoute } from "@tanstack/react-router";
import { parseClickBody, rateLimit, recordSellerClick } from "@/lib/commerce/clicks.server";

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/commerce/click")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
        const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
        if (!rateLimit(`click:${ip}`, 60)) return new Response("Too Many Requests", { status: 429 });
        const raw = await request.text();
        const parsed = parseClickBody(raw);
        if (!parsed) return Response.json({ ok: false }, { status: 400 });
        const result = await recordSellerClick(parsed);
        return Response.json(result, { status: result.ok ? 200 : 400 });
      },
    },
  },
});
