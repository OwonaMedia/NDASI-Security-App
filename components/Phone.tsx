"use client";
import { useEffect, useState } from "react";
const W = 414, H = 868; // outer size of the frame in CSS pixels
/** Shows the demo app inside a smartphone frame. On real phones the app fills the screen. */
export default function Phone() {
  const [scale, setScale] = useState(1);
  const [time, setTime] = useState("");
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 90) / H, (window.innerWidth - 32) / W));
    const tick = () => setTime(new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" }));
    fit(); tick(); window.addEventListener("resize", fit); const id = setInterval(tick, 10000);
    return () => { window.removeEventListener("resize", fit); clearInterval(id); };
  }, []);
  return <div className="stage">
    <p className="stage-head"><a href="/">← NDASI Security</a> · Simulation iPhone · DEMO · <a href="/demo/app">Plein écran</a></p>
    <div className="phone-box" style={{ width: W * scale, height: H * scale }}>
      <div className="phone" style={{ transform: `scale(${scale})` }}>
        <div className="screen">
          <div className="status" aria-hidden><span>{time}</span><i className="island" /><span>●●● ▮</span></div>
          <iframe src="/demo/app" title="NDASI Security – DEMO" allow="fullscreen" allowFullScreen />
          <div className="homebar" aria-hidden />
        </div>
      </div>
    </div>
  </div>;
}
