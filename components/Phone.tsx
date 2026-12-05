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
    const tick = () => setTime(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" }));
    fit(); tick(); window.addEventListener("resize", fit); window.visualViewport?.addEventListener("resize", fit); const id = setInterval(tick, 10000);
    return () => { window.removeEventListener("resize", fit); window.visualViewport?.removeEventListener("resize", fit); clearInterval(id); };
  }, []);
  return <div className="stage">
    <p className="stage-head"><a href="/">← NDASI Security</a> · Simulation iPhone · <a href={src + (hash ?? "")}>Sans cadre</a></p>
    <div className="phone-box" style={{ width: W * scale, height: H * scale }}>
      <div className="phone" style={{ transform: `scale(${scale})` }}>
        <div className="screen">
          <div className="status" aria-hidden><span>{time}</span><i className="island" /><span>●●● ▮</span></div>
          {hash !== null && <iframe src={src + hash} title="NDASI Security" allow="fullscreen" allowFullScreen />}
          <div className="homebar" aria-hidden />
        </div>
      </div>
    </div>
  </div>;
}
