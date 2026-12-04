"use client";
import { useEffect, useRef } from "react";
import { posterSrc, videoSrc } from "../lib/media";
/** Plays licensed sample footage, always marked DEMO. Not a live stream. */
export default function Feed({ cameraId, offline, pan = 0, tilt = 0, zoom = 1, label, controls }: { cameraId: string; offline?: boolean; pan?: number; tilt?: number; zoom?: number; label: string; controls?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    // Only decode videos that are on screen (important on phones).
    const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) v.play().catch(() => {}); else v.pause(); });
    io.observe(v);
    return () => io.disconnect();
  }, [cameraId, offline]);
  // Pan is limited to the margin created by zooming, so no empty edges appear.
  const limit = ((zoom - 1) / zoom) * 50;
  const clamp = (x: number) => Math.max(-limit, Math.min(limit, x));
  return <div className="feed">
    {!offline && <video ref={ref} key={cameraId} src={videoSrc(cameraId)} poster={posterSrc(cameraId)} muted loop playsInline preload="metadata" controls={controls} aria-label={`DEMO ${label}`}
      style={{ transform: `scale(${zoom}) translate(${-clamp(pan)}%, ${-clamp(tilt)}%)` }} />}
    <span className="badge">{offline ? "OFFLINE" : "DEMO"}</span>
    <span className="caption">{label}</span>
  </div>;
}
