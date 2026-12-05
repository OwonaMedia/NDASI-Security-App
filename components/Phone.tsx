"use client";
import { useEffect, useState } from "react";
const W = 414, H = 868; // outer size of the frame in CSS pixels
/** Shows the demo app inside a smartphone frame, scaled to fit every screen. */
export default function Phone({ src = "/demo/app" }: { src?: string }) {
  const [hash, setHash] = useState<string | null>(null);
  useEffect(() => setHash(window.location.hash), []);
  const [scale, setScale] = useState(1);
  const [time, setTime] = useState("");
  useEffect(() => {
    // The whole device must always be visible, in portrait and landscape.
    const fit = () => setScale(Math.max(0.2, Math.min(1, (window.innerHeight - 48) / H, (window.innerWidth - 12) / W)));
    const tick = () => setTime(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" }));
    fit(); tick(); window.addEventListener("resize", fit); window.visualViewport?.addEventListener("resize", fit); const id = setInterval(tick, 10000);
    return () => { window.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("resize", fit); clearInterval(id); };
  }, []);
  return <div className="stage">
    <p className="stage-head"><a href="/">← NDASI Security</a> · iPhone simulation · <a href={src + (hash ?? "")}>No frame</a></p>
    <div className="phone-box" style={{ width: W * scale, height: H * scale }}>
      <div className="phone" style={{ transform: `scale(${scale})` }}>
        <div className="screen">
          <div className="status" aria-hidden><span>{time}</span><i className="island" /><span><svg width="62" height="14" viewBox="0 0 62 14" fill="currentColor">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 5} y={9 - i * 3} width="3.4" height={4 + i * 3} rx="1" />)}<path d="M30 12.5l-2.6-3a4 4 0 0 1 5.2 0zM24.6 6.4a8.2 8.2 0 0 1 10.8 0l-1.5 1.8a6 6 0 0 0-7.8 0z" /><rect x="40" y="2" width="18" height="10" rx="3" fill="none" stroke="currentColor" /><rect x="42" y="4" width="12" height="6" rx="1" /><rect x="59.3" y="5" width="2" height="4" rx="1" /></svg></span></div>
          {hash !== null && <iframe src={src + hash} title="NDASI Security" allow="fullscreen" allowFullScreen />}
          <div className="homebar" aria-hidden />
        </div>
      </div>
    </div>
  </div>;
}
