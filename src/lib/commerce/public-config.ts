import { createServerFn } from "@tanstack/react-start";
import { publicAffiliateConfig } from "@/lib/affiliate/config.server";
import type { AffiliateConfig } from "@/lib/affiliate/config";

export const getCommercePublicConfig = createServerFn({ method: "GET" }).handler(
  async (): Promise<AffiliateConfig> => publicAffiliateConfig(),
);
