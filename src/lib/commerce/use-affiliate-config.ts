import { useEffect, useState } from "react";
import { AFFILIATE_CONFIG, type AffiliateConfig } from "@/lib/affiliate/config";
import { getCommercePublicConfig } from "@/lib/commerce/public-config";

export function useAffiliateConfig(): AffiliateConfig {
  const [config, setConfig] = useState<AffiliateConfig>(AFFILIATE_CONFIG);
  useEffect(() => {
    let cancelled = false;
    void getCommercePublicConfig()
      .then((next) => {
        if (!cancelled) setConfig(next);
      })
      .catch(() => {
        // Keep the committed empty config if the server override cannot load.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return config;
}
