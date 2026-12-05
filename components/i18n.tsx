"use client";
import { useEffect, useState } from "react";
export const LANGS = ["fr", "en"] as const; // order of the translation tuples; English is the default
export type Lang = (typeof LANGS)[number];
// [fr, en]
const d = {
  slogan: ["Votre sécurité. Vos caméras. Votre contrôle.", "Your security. Your cameras. Your control."],
  intro: ["Plateforme de vidéosurveillance pour entreprises, commerces et particuliers. Cette version est une démonstration.", "Video surveillance platform for businesses, shops and homes. This version is a demo."],
  openDemo: ["Ouvrir la démo", "Open demo"],
  features: ["Fonctions présentées dans la démo", "Features shown in the demo"],
  f1: ["Vue en direct simulée avec vidéos d'exemple", "Simulated live view"],
  f2: ["Événements et enregistrements fictifs", "Fictitious events and recordings"],
  f3: ["Rôles et droits d'accès", "Roles and access rights"],
  f4: ["Plusieurs sites", "Multiple sites"],
  pricing: ["Tarifs (exemples, non contractuels)", "Pricing (examples, non-binding)"],
  upTo: ["Jusqu'à", "Up to"], custom: ["Sur mesure", "Custom"], month: ["mois", "month"],
  faq: ["Questions fréquentes", "FAQ"],
  q1: ["Les images sont-elles réelles ?", "Are the images real?"],
  a1: ["Ce sont de vrais enregistrements d'exemple sous licence libre, pas des images en direct. Aucune caméra n'est contrôlée.", "They are real, openly licensed sample recordings, not live images. No camera is controlled."],
  q2: ["Mes modifications sont-elles conservées ?", "Are my changes saved?"],
  a2: ["Uniquement dans ce navigateur, jusqu'à la réinitialisation.", "Only in this browser, until you reset."],
  download: ["Télécharger (démo)", "Download (demo)"],
  credit: ["Vidéos d'exemple (recadrées et compressées), pas des caméras NDASI :", "Sample videos (trimmed and compressed), not NDASI cameras:"],
  products: ["Produits", "Products"], inDemo: ["Visible dans la démo", "Shown in the demo"], planned: ["Prévu – pas encore disponible", "Planned – not available yet"],
  notifications: ["Notifications", "Notifications"], subscription: ["Abonnement", "Subscription"], settings: ["Paramètres", "Settings"], support: ["Assistance", "Support"],
  notifyOff: ["Notifications désactivées", "Notifications disabled"], current: ["Actuel", "Current"], choose: ["Choisir (démo)", "Choose (demo)"], tooSmall: ["Trop de caméras", "Too many cameras"],
  noPayment: ["Prix d'exemple. Aucun paiement n'est effectué.", "Example prices. No payment is made."], noSend: ["Démo : les demandes ne sont pas envoyées.", "Demo: requests are not sent."],
  install: ["Installation", "Installation"], operations: ["Exploitation", "Operations"],
  account: ["Mon compte", "My account"],
  more: ["Plus", "More"],
  dashboard: ["Tableau de bord", "Dashboard"], cameras: ["Caméras", "Cameras"], sites: ["Sites", "Sites"],
  events: ["Événements", "Events"], recordings: ["Enregistrements", "Recordings"], users: ["Utilisateurs", "Users"],
  customers: ["Clients", "Customers"], plans: ["Forfaits", "Plans"], system: ["État système", "System status"],
  view: ["Vue", "View"], reset: ["Réinitialiser la démo", "Reset demo"],
  notice: ["DÉMO – données fictives, vidéos d'exemple (pas en direct). Les droits sont simulés dans le navigateur.", "DEMO – fictitious data, sample videos (not live). Permissions are simulated in the browser."],
  total: ["Total", "Total"], online: ["En ligne", "Online"], offline: ["Hors ligne", "Offline"], open: ["Non traités", "Open"],
  perDay: ["Événements par jour", "Events per day"], latest: ["Derniers événements", "Latest events"],
  all: ["Tous", "All"], search: ["Rechercher", "Search"], grid: ["Grille", "Grid"], single: ["Unique", "Single"],
  back: ["Retour", "Back"], full: ["Plein écran", "Fullscreen"], snapshot: ["Capture", "Snapshot"],
  ptz: ["PTZ (simulé)", "PTZ (simulated)"], rec: ["Enregistrement", "Recording"],
  off: ["Arrêt", "Off"], continuous: ["Continu", "Continuous"], motion: ["Sur mouvement", "On motion"],
  name: ["Nom", "Name"], addCam: ["Ajouter une caméra démo", "Add demo camera"], addSite: ["Ajouter un site", "Add site"],
  add: ["Ajouter", "Add"], ack: ["Traiter", "Acknowledge"], done: ["Traité", "Done"],
  play: ["Lire", "Play"], pause: ["Pause", "Pause"], del: ["Supprimer", "Delete"], date: ["Date", "Date"],
  none: ["Aucun résultat", "No results"], noconf: ["NON CONFIGURÉ", "NOT CONFIGURED"], role: ["Rôle", "Role"],
  MOTION: ["Mouvement détecté", "Motion detected"], PERSON: ["Personne détectée", "Person detected"],
  CAMERA_OFFLINE: ["Caméra hors ligne", "Camera offline"], CAMERA_ONLINE: ["Caméra en ligne", "Camera online"],
  RECORDING_STARTED: ["Enregistrement démarré", "Recording started"], RECORDING_STOPPED: ["Enregistrement terminé", "Recording stopped"],
  STORAGE_WARNING: ["Alerte stockage", "Storage warning"], SYSTEM_WARNING: ["Alerte système", "System warning"],
} satisfies Record<string, [string, string]>;
export type Key = keyof typeof d;
export function useLang() {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => { try { const s = localStorage.getItem("ndasi-lang") as Lang; if (LANGS.includes(s)) setLang(s); } catch {} }, []);
  const change = (l: Lang) => { setLang(l); document.documentElement.lang = l; try { localStorage.setItem("ndasi-lang", l); } catch {} };
  const trFor = (l: Lang) => (fr: string, en: string) => [fr, en][LANGS.indexOf(l)]!;
  return { lang, setLang: change, trFor, t: (k: Key) => d[k][LANGS.indexOf(lang)]! };
}
export function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return <div className="row">{(["en", "fr"] as const).map((l) => <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>;
}
