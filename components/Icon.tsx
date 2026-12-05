/** Small original line icons. */
const P: Record<string, string> = {
  dashboard: "M4 11 12 4l8 7M6 10v10h12V10", cameras: "M3 7h12v10H3zM15 11l6-3v8l-6-3", recordings: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M10 9l5 3-5 3z",
  events: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4", more: "M5 12h.01M12 12h.01M19 12h.01", install: "M12 5v14M5 12h14", operations: "M12 3l7 3v6c0 5-3 7-7 9-4-2-7-4-7-9V6zM9 12l2 2 4-4",
  sites: "M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12M12 7v4M10 9h4", users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-4 3-6 6-6s6 2 6 6M17 8v6M14 11h6",
  notifications: "M4 5h16v11H9l-5 4z", subscription: "M3 6h18v12H3zM3 10h18", settings: "M4 8h10M18 8h2M4 16h2M10 16h10M16 6v4M8 14v4", support: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.5 9.5a2.5 2.5 0 1 1 3 2.500v2M12 17h.01",
};
export default function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[name] ?? P.more} /></svg>;
}
/** CM REC logo (blinking record dot). Still image for people who prefer reduced motion. */
export function Brand() {
  return <><picture className="logo"><source srcSet="/brand/cmrec.png" media="(prefers-reduced-motion: reduce)" /><img src="/brand/cmrec.gif" width={140} height={32} alt="CM REC" /></picture><span className="by">by NDASI</span></>;
}
