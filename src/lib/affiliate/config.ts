export type Network =
  | "amazon"
  | "avantlink"
  | "ebay"
  | "tirerack"
  | "cj"
  | "impact"
  | "rakuten"
  | "direct";

export type MerchantProgram = {
  id: string;
  network: Network;
  enabled: boolean;
  sellerHosts: string[];
  categories?: string[];
  query?: Record<string, string>;
  trackingTemplate?: string;
  trackingHosts?: string[];
  merchantId?: string;
};

export type AffiliateTags = {
  amazon: string;
  avantlink: string;
  ebay: string;
  tirerack: string;
  cj: string;
  impact: string;
  rakuten: string;
  direct: {
    prinsu: string;
    cbi: string;
    nvmos: string;
    diodeDynamics: string;
  };
};

export type AffiliateConfig = {
  enabled: boolean;
  tags: AffiliateTags;
  merchants: MerchantProgram[];
};

export const AFFILIATE_CONFIG: AffiliateConfig = {
  enabled: false,
  tags: {
    amazon: "",
    avantlink: "",
    ebay: "",
    tirerack: "",
    cj: "",
    impact: "",
    rakuten: "",
    direct: {
      prinsu: "",
      cbi: "",
      nvmos: "",
      diodeDynamics: "",
    },
  },
  merchants: [
    {
      id: "amazon",
      network: "amazon",
      enabled: false,
      sellerHosts: ["amazon.com"],
      query: { tag: "" },
    },
    {
      id: "ebay",
      network: "ebay",
      enabled: false,
      sellerHosts: ["ebay.com"],
      query: {
        mkevt: "1",
        mkcid: "1",
        mkrid: "711-53200-19255-0",
        siteid: "0",
        toolid: "10001",
        campid: "",
        customid: "",
      },
    },
    {
      id: "avantlink-baja",
      network: "avantlink",
      enabled: false,
      sellerHosts: ["bajadesigns.com"],
      merchantId: "",
      trackingTemplate:
        "https://www.avantlink.com/click.php?tt=cl&merchant_id={merchant_id}&website_id={tag}&url={url}&ctc={subid}",
      trackingHosts: ["avantlink.com"],
    },
    {
      id: "avantlink-arb",
      network: "avantlink",
      enabled: false,
      sellerHosts: ["arbusa.com", "store.arbusa.com"],
      merchantId: "",
      trackingTemplate:
        "https://www.avantlink.com/click.php?tt=cl&merchant_id={merchant_id}&website_id={tag}&url={url}&ctc={subid}",
      trackingHosts: ["avantlink.com"],
    },
    {
      id: "cj-simpletire",
      network: "cj",
      enabled: false,
      sellerHosts: ["simpletire.com"],
      trackingTemplate: "",
      trackingHosts: ["kqzyfj.com", "jdoqocy.com", "dpbolvw.net", "anrdoezrs.net", "tkqlhce.com"],
    },
    {
      id: "tirerack",
      network: "tirerack",
      enabled: false,
      sellerHosts: ["tirerack.com"],
      trackingTemplate: "",
      trackingHosts: ["tirerack.com"],
    },
    {
      id: "direct-prinsu",
      network: "direct",
      enabled: false,
      sellerHosts: ["prinsu.com"],
      query: { ref: "" },
    },
    {
      id: "direct-cbi",
      network: "direct",
      enabled: false,
      sellerHosts: ["cbioffroadfab.com"],
      query: { ref: "" },
    },
    {
      id: "direct-nvmos",
      network: "direct",
      enabled: false,
      sellerHosts: ["nvmos.com"],
      query: { ref: "" },
    },
    {
      id: "direct-diode",
      network: "direct",
      enabled: false,
      sellerHosts: ["diodedynamics.com"],
      query: { ref: "" },
    },
    {
      id: "impact-carid",
      network: "impact",
      enabled: false,
      sellerHosts: ["carid.com"],
      trackingTemplate: "",
      trackingHosts: [],
    },
    {
      id: "impact-advance",
      network: "impact",
      enabled: false,
      sellerHosts: ["advanceautoparts.com", "shop.advanceautoparts.com"],
      trackingTemplate: "",
      trackingHosts: [],
    },
    {
      id: "rakuten",
      network: "rakuten",
      enabled: false,
      sellerHosts: [],
      trackingTemplate: "",
      trackingHosts: [],
    },
  ],
};

export function cloneAffiliateConfig(config: AffiliateConfig = AFFILIATE_CONFIG): AffiliateConfig {
  return {
    enabled: config.enabled,
    tags: {
      ...config.tags,
      direct: { ...config.tags.direct },
    },
    merchants: config.merchants.map((merchant) => ({
      ...merchant,
      sellerHosts: [...merchant.sellerHosts],
      categories: merchant.categories ? [...merchant.categories] : undefined,
      query: merchant.query ? { ...merchant.query } : undefined,
      trackingHosts: merchant.trackingHosts ? [...merchant.trackingHosts] : undefined,
    })),
  };
}
