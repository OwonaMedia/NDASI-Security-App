"use client";
import { useLang, type Lang } from "./i18n";
import { MODES, type SiteMode } from "../lib/ops";
import type { Camera, Site } from "../lib/types";
export interface LogEntry { at: string; text: string; customerId: string }
export default function Operations({ lang, sites, cameras, modes, setMode, restart, disconnect, restarting, checks, check, log }: { lang: Lang; sites: Site[]; cameras: Camera[]; modes: Record<string, SiteMode>; setMode: (s: Site, m: SiteMode) => void; restart: (c: Camera) => void; disconnect: (c: Camera) => void; restarting: string[]; checks: Record<string, string>; check: (key: string, on: boolean) => void; log: LogEntry[] }) {
  const L = useLang().trFor(lang);
  const names: Record<SiteMode, string> = { home: L("Présent", "Home"), away: L("Absent", "Away"), night: L("Nuit", "Night"), off: L("Désactivé", "Disarmed") };
  const hints: Record<SiteMode, string> = { home: L("Alertes uniquement pour les personnes.", "Alerts for people only."), away: L("Alertes pour tout mouvement.", "Alerts for all motion."), night: L("Alertes entre 18 h et 6 h.", "Alerts between 18:00 and 06:00."), off: L("Aucune alerte de mouvement.", "No motion alerts.") };
  const offline = cameras.filter((c) => c.status === "OFFLINE" && !restarting.includes(c.id));
  return <>
    <h3>{L("Mode de surveillance", "Security mode")}</h3>
    {sites.map((s) => { const m = modes[s.id] ?? "away"; return <div key={s.id}><b>{s.name}</b><div className="row">{MODES.map((x) => <button key={x} data-mode={x} aria-pressed={m === x} onClick={() => setMode(s, x)}>{names[x]}</button>)}</div><small>{hints[m]}</small></div>; })}
    <h3>{L("État des caméras", "Camera health")}</h3>
    <p>{offline.length === 0 ? `✓ ${L("Aucune caméra hors ligne", "No camera offline")}` : `${offline.length} ${L("hors ligne", "offline")}`}</p>
    <ul className="list">{cameras.map((c) => { const busy = restarting.includes(c.id); const n = Number(c.id.replace(/\D/g, "").slice(-2)) || 1; return <li key={c.id} data-health={c.name}><span><b>{c.name}</b><br /><small>{busy ? L("Redémarrage…", "Restarting…") : c.status === "OFFLINE" ? L("Vérifier alimentation et réseau", "Check power and network") : `${L("Signal", "Signal")} ${62 + (n * 7) % 35} % · ${c.resolution} (${L("simulé", "simulated")})`}</small></span>
      {c.status === "OFFLINE" || busy ? <button data-restart disabled={busy} onClick={() => restart(c)}>{L("Redémarrer (simulé)", "Restart (simulated)")}</button> : <button data-outage onClick={() => disconnect(c)}>{L("Simuler une panne", "Simulate outage")}</button>}</li>; })}</ul>
    <h3>{L("Infrastructure", "Infrastructure")}</h3>
    <ul className="list">{[L("Passerelle CM REC", "CM REC gateway"), L("Serveur média", "Media server"), L("Stockage cloud", "Cloud storage")].map((x) => <li key={x}><b>{x}</b><small>{L("NON CONFIGURÉ", "NOT CONFIGURED")}</small></li>)}</ul>
    <h3>{L("Entretien", "Maintenance")}</h3>
    {[L("Nettoyer les objectifs (mensuel)", "Clean lenses (monthly)"), L("Vérifier les mises à jour du firmware", "Check firmware updates"), L("Tester la relecture", "Test playback")].map((x, i) => <label className="check" key={x}><input type="checkbox" data-maint checked={!!checks[i]} onChange={(e) => check(String(i), e.target.checked)} /> {x}{checks[i] ? <small>✓ {new Date(checks[i]!).toLocaleDateString("en-GB")}</small> : null}</label>)}
    <h3>{L("Journal d'activité", "Activity log")}</h3>
    <ul className="list">{log.length === 0 && <li>—</li>}{log.map((e, i) => <li key={i}><span>{e.text}</span><small>{new Date(e.at).toLocaleTimeString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Africa/Douala" })}</small></li>)}</ul>
  </>;
}
