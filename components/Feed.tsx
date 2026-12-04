"use client";
import { useEffect, useRef } from "react";
/** Synthetic scene drawn on a canvas. Clearly labelled DEMO; not a real stream. */
export default function Feed({ seed, offline, playing = true, pan = 0, tilt = 0, zoom = 1, label }: { seed: string; offline?: boolean; playing?: boolean; pan?: number; tilt?: number; zoom?: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    const h = [...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;
    const draw = () => {
      const t = clock.current;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#05080d"; g.fillRect(0, 0, 640, 360);
      if (!offline) {
        g.translate(320, 180); g.scale(zoom, zoom); g.translate(-320 - pan, -180 - tilt);
        g.fillStyle = `hsl(${h} 18% 22%)`; g.fillRect(-200, -100, 1040, 330);
        g.fillStyle = `hsl(${h} 10% 34%)`; g.fillRect(-200, 230, 1040, 260);
        for (let i = 0; i < 5; i++) { g.fillStyle = `hsl(${(h + i * 40) % 360} 20% ${28 + i * 3}%)`; g.fillRect(20 + i * 125, 90 + ((h + i * 37) % 60), 80, 150 - ((h + i * 37) % 60)); }
        const x = ((t * (2 + (h % 3)) + h * 3) % 760) - 60;
        g.fillStyle = "#d9c9a3"; g.beginPath(); g.arc(x, 225, 13, 0, 7); g.fill(); g.fillRect(x - 12, 240, 24, 60);
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      g.fillStyle = "#fff"; g.font = "bold 20px monospace";
      g.fillText(offline ? "OFFLINE" : "DEMO", 14, 28);
      g.font = "14px monospace"; g.fillText(label, 14, 346);
      if (!offline) g.fillText(`T+${String(Math.floor(t / 10)).padStart(4, "0")}s`, 540, 28);
    };
    draw();
    if (offline || !playing) return;
    const id = setInterval(() => { clock.current++; draw(); }, 100);
    return () => clearInterval(id);
  }, [seed, offline, playing, pan, tilt, zoom, label]);
  return <canvas ref={ref} width={640} height={360} className="feed" role="img" aria-label={`DEMO ${label}`} />;
}
