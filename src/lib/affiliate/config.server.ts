import { env } from "@/lib/env.server";
import { AFFILIATE_CONFIG, cloneAffiliateConfig, type AffiliateConfig } from "@/lib/affiliate/config";
import { programIsActive } from "@/lib/affiliate/links";

function override(key: string, current: string): string {
  return env(key) ?? current;
}

export function resolveAffiliateConfig(): AffiliateConfig {
  const config = cloneAffiliateConfig(AFFILIATE_CONFIG);
  if (env("AFFILIATES_ENABLED") === "true") config.enabled = true;
  if (env("AFFILIATES_ENABLED") === "false") config.enabled = false;
  config.tags.amazon = override("AFFILIATE_AMAZON_TAG", config.tags.amazon);
  config.tags.avantlink = override("AFFILIATE_AVANTLINK_WEBSITE_ID", config.tags.avantlink);
  config.tags.ebay = override("AFFILIATE_EBAY_CAMPAIGN_ID", config.tags.ebay);
  config.tags.tirerack = override("AFFILIATE_TIRERACK_ID", config.tags.tirerack);
  config.tags.cj = override("AFFILIATE_CJ_ID", config.tags.cj);
  config.tags.impact = override("AFFILIATE_IMPACT_ID", config.tags.impact);
  config.tags.rakuten = override("AFFILIATE_RAKUTEN_ID", config.tags.rakuten);
  config.tags.direct.prinsu = override("AFFILIATE_DIRECT_PRINSU", config.tags.direct.prinsu);
  config.tags.direct.cbi = override("AFFILIATE_DIRECT_CBI", config.tags.direct.cbi);
  config.tags.direct.nvmos = override("AFFILIATE_DIRECT_NVMOS", config.tags.direct.nvmos);
  config.tags.direct.diodeDynamics = override("AFFILIATE_DIRECT_DIODE", config.tags.direct.diodeDynamics);

  const bajaMerchant = env("AFFILIATE_AVANTLINK_BAJA_MERCHANT_ID");
  const arbMerchant = env("AFFILIATE_AVANTLINK_ARB_MERCHANT_ID");
  const enableMerchants = new Set(
    (env("AFFILIATE_ENABLE_MERCHANTS") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
  for (const merchant of config.merchants) {
    if (enableMerchants.has(merchant.id) || enableMerchants.has(merchant.network)) merchant.enabled = true;
    if (merchant.id === "avantlink-baja" && bajaMerchant) merchant.merchantId = bajaMerchant;
    if (merchant.id === "avantlink-arb" && arbMerchant) merchant.merchantId = arbMerchant;
    if (merchant.network === "amazon" && config.tags.amazon) {
      merchant.query = { ...(merchant.query ?? {}), tag: config.tags.amazon };
    }
    if (merchant.network === "ebay" && config.tags.ebay) {
      merchant.query = { ...(merchant.query ?? {}), campid: config.tags.ebay };
    }
    if (merchant.enabled && !programIsActive({ ...merchant, enabled: true }, { ...config, enabled: true })) {
      console.warn(`[affiliate] program ${merchant.id} is inactive because required identifiers are missing`);
    }
  }
  return config;
}

export function publicAffiliateConfig(): AffiliateConfig {
  return resolveAffiliateConfig();
}
