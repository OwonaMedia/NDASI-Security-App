"use client";
import { useLang, type Lang } from "./i18n";
export interface CamConfig { sensitivity: number; zone: string; privacy: boolean; notify: string; quality: string }
export const DEFAULT_CONFIG: CamConfig = { sensitivity: 50, zone: "all", privacy: false, notify: "always", quality: "auto" };
export default function CameraSettings({ lang, value: v, change }: { lang: Lang; value: CamConfig; change: (v: CamConfig) => void }) {
  const L = useLang().trFor(lang);
  const sel = (label: string, key: "zone" | "notify" | "quality", opts: [string, string][]) => <label className="check">{label} <select data-cfg={key} value={v[key]} onChange={(e) => change({ ...v, [key]: e.target.value })}>{opts.map(([o, n]) => <option key={o} value={o}>{n}</option>)}</select></label>;
  return <details><summary>{L("Réglages avancés (simulés)", "Advanced settings (simulated)")}</summary>
    <label className="check">{L("Sensibilité mouvement", "Motion sensitivity")} {v.sensitivity}% <input type="range" min={0} max={100} value={v.sensitivity} onChange={(e) => change({ ...v, sensitivity: Number(e.target.value) })} /></label>
    {sel(L("Zone d'activité", "Activity zone"), "zone", [["all", L("Toute l'image", "Whole image")], ["left", L("Moitié gauche", "Left half")], ["right", L("Moitié droite", "Right half")]])}
    {sel(L("Notifications", "Notifications"), "notify", [["always", L("Toujours", "Always")], ["night", "18:00–06:00"], ["never", L("Jamais", "Never")]])}
    {sel(L("Qualité", "Quality"), "quality", [["auto", "Auto"], ["hd", "HD"], ["sd", L("SD (économie de données)", "SD (data saver)")]])}
    <label className="check"><input type="checkbox" checked={v.privacy} onChange={(e) => change({ ...v, privacy: e.target.checked })} /> {L("Masque de confidentialité", "Privacy mask")}</label>
  </details>;
}
