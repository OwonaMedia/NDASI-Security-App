/** Example prices for the demo only, not NDASI contract prices. */
export const EXAMPLE_PLANS = [
  { name: "STARTER", max: 2, price: 10000 },
  { name: "BUSINESS", max: 8, price: 30000 },
  { name: "PROFESSIONAL", max: 20, price: 70000 },
  { name: "ENTERPRISE", max: 0, price: 0 },
];
/** max 0 = unlimited (individual offer). */
export const atLimit = (cameraCount: number, plan: number) => { const max = EXAMPLE_PLANS[plan]?.max ?? 0; return max > 0 && cameraCount >= max; };
