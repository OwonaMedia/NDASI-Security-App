"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "./i18n";
import type { CamConfig } from "../lib/config";
import { posterSrc, videoSrc } from "../lib/media";
/** Plays licensed sample footage, always marked DEMO. Not a live stream. */
export default function Feed({ cameraId, offline, pan = 0, tilt = 0, zoom = 1, label, controls, live, recording, config, sound, light }: { cameraId: string; offline?: boolean; pan?: number; tilt?: number; zoom?: number; label: string; controls?: boolean; live?: boolean; recording?: boolean; config?: CamConfig; sound?: boolean; light?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { lang, trFor } = useLang();
  const L = trFor(lang);
  // On-screen timestamp like a real camera, in Cameroon time.
  const [now, setNow] = useState("");
  useEffect(() => {
    if (!live || offline) return;
    const tick = () => setNow(new Date(Date.now() + 3600_000).toISOString().replace("T", " ").slice(0, 19));
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, [live, offline]);
  const masked = !!config?.privacy && !offline;
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // required for autoplay; the sample clips carry no audio
    // Only decode videos that are on screen (important on phones).
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, [cameraId, offline, masked]);
  // Pan is limited to the margin created by zooming, so no empty edges appear.
  const limit = ((zoom - 1) / zoom) * 50;
  const clamp = (x: number) => Math.max(-limit, Math.min(limit, x));
  return <div className="feed">
    {!offline && !masked && <video ref={ref} key={cameraId} src={videoSrc(cameraId)} poster={posterSrc(cameraId)} muted loop playsInline preload="metadata" controls={controls} aria-label={`DEMO ${label}`}
      style={{ transform: `scale(${zoom}) translate(${-clamp(pan)}%, ${-clamp(tilt)}%)`, filter: [config?.quality === "sd" ? "blur(0.8px) contrast(.95)" : "", light ? "brightness(1.35)" : ""].join(" ").trim() || undefined }} />}
    {masked && <span className="cover">{L("Masque de confidentialité actif", "Privacy mask on")}</span>}
    {offline && <span className="cover">{L("Caméra hors ligne", "Camera offline")}</span>}
    {!offline && !masked && config && config.zone !== "all" && <span className={`zone ${config.zone}`} aria-hidden />}
    {live && !offline && <span className="stamp">{recording && !masked && <i className="recdot">REC</i>}{config?.quality === "sd" ? "SD " : ""}{now}{sound ? " ♪" : ""}</span>}
    <span className="badge">{offline ? "OFFLINE" : "DEMO"}</span>
    <span className="caption">{label}</span>
  </div>;
}
