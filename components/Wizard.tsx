"use client";
import { useState } from "react";
import Feed from "./Feed";
import { useLang, type Lang } from "./i18n";
import type { Site } from "../lib/types";
/** Guided installation. Discovery and tests are simulated. */
export default function Wizard({ lang, sites, finish }: { lang: Lang; sites: Site[]; finish: (siteId: string, name: string) => void }) {
  const L = useLang().trFor(lang);
  const [step, setStep] = useState(0); const [site, setSite] = useState(sites[0]?.id ?? ""); const [found, setFound] = useState(""); const [name, setName] = useState(""); const [checks, setChecks] = useState([false, false, false]);
  const titles = [L("Site", "Standort", "Site"), L("Préparation", "Vorbereitung", "Preparation"), L("Recherche", "Kamerasuche", "Discovery"), L("Nom", "Name", "Name"), L("Test", "Funktionstest", "Test")];
  const items = [L("Caméra alimentée (PoE ou adaptateur)", "Kamera mit Strom versorgt (PoE oder Netzteil)", "Camera powered (PoE or adapter)"), L("Caméra reliée au même réseau", "Kamera im selben Netzwerk", "Camera on the same network"), L("Mot de passe d'usine à changer sur la caméra", "Werkspasswort an der Kamera geändert", "Factory password changed on the camera")];
  const ready = [!!site, checks.every(Boolean), !!found, !!name.trim(), true][step];
  return <div className="card"><p><small>{L("Étape", "Schritt", "Step")} {step + 1}/5 · SIMULATION</small></p><h3>{titles[step]}</h3>
    {step === 0 && <select aria-label="site" value={site} onChange={(e) => setSite(e.target.value)}>{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
    {step === 1 && items.map((x, i) => <label className="check" key={x}><input type="checkbox" checked={checks[i]} onChange={(e) => setChecks(checks.map((c, j) => j === i ? e.target.checked : c))} /> {x}</label>)}
    {step === 2 && <div className="stack"><p><small>{L("Modèles fictifs. La détection réelle nécessitera la passerelle NDASI.", "Fiktive Modelle. Echte Suche benötigt später das NDASI Gateway.", "Fictitious models. Real discovery will require the NDASI gateway.")}</small></p>{["ONVIF · Demo Dome 4MP", "ONVIF · Demo Bullet 2MP"].map((m) => <button key={m} data-found aria-pressed={found === m} onClick={() => setFound(m)}>{m}</button>)}</div>}
    {step === 3 && <input aria-label="camera-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={L("ex. Entrée", "z. B. Eingang", "e.g. Entrance")} />}
    {step === 4 && <><Feed cameraId="cam1" label={name} /><p>✓ {L("Image d'exemple affichée (test simulé)", "Beispielbild sichtbar (Test simuliert)", "Sample image shown (simulated test)")}</p></>}
    <div className="row">{step > 0 && <button onClick={() => setStep(step - 1)}>{L("Retour", "Zurück", "Back")}</button>}
      <button className="primary" data-next disabled={!ready} onClick={() => step < 4 ? setStep(step + 1) : finish(site, name)}>{step < 4 ? L("Continuer", "Weiter", "Continue") : L("Terminer", "Abschließen", "Finish")}</button></div></div>;
}
