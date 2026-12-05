"use client";
import { useLang, type Lang } from "./i18n";
import { MODES, type SiteMode } from "../lib/ops";
import type { Camera, Site } from "../lib/types";
export interface LogEntry { at: string; text: string; customerId: string }
export default function Operations({ lang, sites, cameras, modes, setMode, restart, log }: { lang: Lang; sites: Site[]; cameras: Camera[]; modes: Record<string, SiteMode>; setMode: (s: Site, m: SiteMode) => void; restart: (c: Camera) => void; log: LogEntry[] }) {
  const L = useLang().trFor(lang);
  const names: Record<SiteMode, string> = { home: L("Présent", "Zuhause", "Home"), away: L("Absent", "Abwesend", "Away"), night: L("Nuit", "Nacht", "Night"), off: L("Désactivé", "Unscharf", "Disarmed") };
  const offline = cameras.filter((c) => c.status === "OFFLINE");
  return <>
    <h3>{L("Mode de surveillance", "Überwachungsmodus", "Security mode")}</h3>
    {sites.map((s) => <div key={s.id}><b>{s.name}</b><div className="row">{MODES.map((m) => <button key={m} data-mode={m} aria-pressed={(modes[s.id] ?? "off") === m} onClick={() => setMode(s, m)}>{names[m]}</button>)}</div></div>)}
    <h3>{L("État des caméras", "Kamerazustand", "Camera health")}</h3>
    {offline.length === 0 ? <p>✓ {L("Aucune caméra hors ligne", "Keine Kamera offline", "No camera offline")}</p> : <ul className="list">{offline.map((c) => <li key={c.id}><span>{c.name}<br /><small>{L("Vérifier alimentation et réseau", "Strom und Netzwerk prüfen", "Check power and network")}</small></span><button onClick={() => restart(c)}>{L("Redémarrer (simulé)", "Neustart (simuliert)", "Restart (simulated)")}</button></li>)}</ul>}
    <h3>{L("Infrastructure", "Infrastruktur", "Infrastructure")}</h3>
    <ul className="list">{[L("Passerelle NDASI", "NDASI Gateway", "NDASI gateway"), L("Serveur média", "Medienserver", "Media server"), L("Stockage cloud", "Cloud-Speicher", "Cloud storage")].map((x) => <li key={x}><b>{x}</b><small>{L("NON CONFIGURÉ", "NICHT KONFIGURIERT", "NOT CONFIGURED")}</small></li>)}</ul>
    <h3>{L("Entretien", "Wartung", "Maintenance")}</h3>
    {[L("Nettoyer les objectifs (mensuel)", "Objektive reinigen (monatlich)", "Clean lenses (monthly)"), L("Vérifier les mises à jour du firmware", "Firmware-Updates prüfen", "Check firmware updates"), L("Tester la relecture", "Wiedergabe testen", "Test playback")].map((x) => <label className="check" key={x}><input type="checkbox" /> {x}</label>)}
    <h3>{L("Journal d'activité", "Aktivitätsprotokoll", "Activity log")}</h3>
    <ul className="list">{log.length === 0 && <li>—</li>}{log.map((e, i) => <li key={i}><span>{e.text}</span><small>{new Date(e.at).toLocaleTimeString(lang)}</small></li>)}</ul>
  </>;
}
