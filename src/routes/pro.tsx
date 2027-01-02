import { createFileRoute } from "@tanstack/react-router";
import { ProPaywall } from "@/components/pro-paywall";

export const Route = createFileRoute("/pro")({
  component: ProPage,
});

function ProPage() {
  return <ProPaywall comingSoon billingReady={false} />;
}
