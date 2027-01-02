/** Each money-side feature has its own switch. Spec defaults stay off. */
export const FEATURE_FLAGS = {
  affiliates: false,
  clickTracking: true,
  sponsorship: false,
  billing: false,
  pro: false,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;
