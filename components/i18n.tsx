"use client";
import { useEffect, useState } from "react";
export const LANGS = ["fr", "de", "en"] as const;
export type Lang = (typeof LANGS)[number];
// [fr, de, en]
const d = {
  slogan: ["Votre sécurité. Vos caméras. Votre contrôle.", "Ihre Sicherheit. Ihre Kameras. Ihre Kontrolle.", "Your security. Your cameras. Your control."],
  intro: ["Plateforme de vidéosurveillance pour entreprises, commerces et particuliers. Cette version est une démonstration.", "Videoüberwachungsplattform für Unternehmen, Geschäfte und Privatkunden. Diese Version ist eine Demo.", "Video surveillance platform for businesses, shops and homes. This version is a demo."],
  openDemo: ["Ouvrir la démo", "Demo öffnen", "Open demo"],
  features: ["Fonctions présentées dans la démo", "In der Demo gezeigte Funktionen", "Features shown in the demo"],
  f1: ["Vue en direct simulée avec vidéos d'exemple", "Simulierte Live-Ansicht", "Simulated live view"],
  f2: ["Événements et enregistrements fictifs", "Fiktive Ereignisse und Aufzeichnungen", "Fictitious events and recordings"],
  f3: ["Rôles et droits d'accès", "Rollen und Zugriffsrechte", "Roles and access rights"],
  f4: ["Plusieurs sites", "Mehrere Standorte", "Multiple sites"],
  pricing: ["Tarifs (exemples, non contractuels)", "Tarife (Beispiele, unverbindlich)", "Pricing (examples, non-binding)"],
  upTo: ["Jusqu'à", "Bis zu", "Up to"], custom: ["Sur mesure", "Individuell", "Custom"], month: ["mois", "Monat", "month"],
  faq: ["Questions fréquentes", "Häufige Fragen", "FAQ"],
  q1: ["Les images sont-elles réelles ?", "Sind die Bilder echt?", "Are the images real?"],
  a1: ["Ce sont de vrais enregistrements d'exemple sous licence libre, pas des images en direct. Aucune caméra n'est contrôlée.", "Es sind echte, frei lizenzierte Beispielaufnahmen, keine Live-Bilder. Es wird keine Kamera gesteuert.", "They are real, openly licensed sample recordings, not live images. No camera is controlled."],
  q2: ["Mes modifications sont-elles conservées ?", "Bleiben meine Änderungen erhalten?", "Are my changes saved?"],
  a2: ["Uniquement dans ce navigateur, jusqu'à la réinitialisation.", "Nur in diesem Browser, bis zum Zurücksetzen.", "Only in this browser, until you reset."],
  download: ["Télécharger (démo)", "Herunterladen (Demo)", "Download (demo)"],
  credit: ["Vidéos d'exemple (recadrées et compressées), pas des caméras NDASI :", "Beispielvideos (gekürzt und komprimiert), keine NDASI-Kameras:", "Sample videos (trimmed and compressed), not NDASI cameras:"],
  products: ["Produits", "Produkte", "Products"], inDemo: ["Visible dans la démo", "In der Demo sichtbar", "Shown in the demo"], planned: ["Prévu – pas encore disponible", "Geplant – noch nicht verfügbar", "Planned – not available yet"],
  notifications: ["Notifications", "Benachrichtigungen", "Notifications"], subscription: ["Abonnement", "Abonnement", "Subscription"], settings: ["Paramètres", "Einstellungen", "Settings"], support: ["Assistance", "Support", "Support"],
  notifyOff: ["Notifications désactivées", "Benachrichtigungen deaktiviert", "Notifications disabled"], current: ["Actuel", "Aktuell", "Current"], choose: ["Choisir (démo)", "Wählen (Demo)", "Choose (demo)"], tooSmall: ["Trop de caméras", "Zu viele Kameras", "Too many cameras"],
  noPayment: ["Prix d'exemple. Aucun paiement n'est effectué.", "Beispielpreise. Es erfolgt keine Zahlung.", "Example prices. No payment is made."], noSend: ["Démo : les demandes ne sont pas envoyées.", "Demo: Anfragen werden nicht versendet.", "Demo: requests are not sent."],
  install: ["Installation", "Installation", "Installation"], operations: ["Exploitation", "Betrieb", "Operations"],
  account: ["Mon compte", "Mein Konto", "My account"],
  more: ["Plus", "Mehr", "More"],
  dashboard: ["Tableau de bord", "Dashboard", "Dashboard"], cameras: ["Caméras", "Kameras", "Cameras"], sites: ["Sites", "Standorte", "Sites"],
  events: ["Événements", "Ereignisse", "Events"], recordings: ["Enregistrements", "Aufzeichnungen", "Recordings"], users: ["Utilisateurs", "Benutzer", "Users"],
  customers: ["Clients", "Kunden", "Customers"], plans: ["Forfaits", "Tarife", "Plans"], system: ["État système", "Systemstatus", "System status"],
  view: ["Vue", "Ansicht", "View"], reset: ["Réinitialiser la démo", "Demo zurücksetzen", "Reset demo"],
  notice: ["DÉMO – données fictives, vidéos d'exemple (pas en direct). Les droits sont simulés dans le navigateur.", "DEMO – fiktive Daten, Beispielvideos (nicht live). Rechte werden im Browser simuliert.", "DEMO – fictitious data, sample videos (not live). Permissions are simulated in the browser."],
  total: ["Total", "Gesamt", "Total"], online: ["En ligne", "Online", "Online"], offline: ["Hors ligne", "Offline", "Offline"], open: ["Non traités", "Offen", "Open"],
  perDay: ["Événements par jour", "Ereignisse pro Tag", "Events per day"], latest: ["Derniers événements", "Letzte Ereignisse", "Latest events"],
  all: ["Tous", "Alle", "All"], search: ["Rechercher", "Suchen", "Search"], grid: ["Grille", "Raster", "Grid"], single: ["Unique", "Einzeln", "Single"],
  back: ["Retour", "Zurück", "Back"], full: ["Plein écran", "Vollbild", "Fullscreen"], snapshot: ["Capture", "Schnappschuss", "Snapshot"],
  ptz: ["PTZ (simulé)", "PTZ (simuliert)", "PTZ (simulated)"], rec: ["Enregistrement", "Aufzeichnung", "Recording"],
  off: ["Arrêt", "Aus", "Off"], continuous: ["Continu", "Kontinuierlich", "Continuous"], motion: ["Sur mouvement", "Bei Bewegung", "On motion"],
  name: ["Nom", "Name", "Name"], addCam: ["Ajouter une caméra démo", "Demo-Kamera anlegen", "Add demo camera"], addSite: ["Ajouter un site", "Standort hinzufügen", "Add site"],
  add: ["Ajouter", "Hinzufügen", "Add"], ack: ["Traiter", "Erledigen", "Acknowledge"], done: ["Traité", "Erledigt", "Done"],
  play: ["Lire", "Abspielen", "Play"], pause: ["Pause", "Pause", "Pause"], del: ["Supprimer", "Löschen", "Delete"], date: ["Date", "Datum", "Date"],
  none: ["Aucun résultat", "Keine Ergebnisse", "No results"], noconf: ["NON CONFIGURÉ", "NICHT KONFIGURIERT", "NOT CONFIGURED"], role: ["Rôle", "Rolle", "Role"],
  MOTION: ["Mouvement détecté", "Bewegung erkannt", "Motion detected"], PERSON: ["Personne détectée", "Person erkannt", "Person detected"],
  CAMERA_OFFLINE: ["Caméra hors ligne", "Kamera offline", "Camera offline"], CAMERA_ONLINE: ["Caméra en ligne", "Kamera online", "Camera online"],
  RECORDING_STARTED: ["Enregistrement démarré", "Aufzeichnung gestartet", "Recording started"], RECORDING_STOPPED: ["Enregistrement terminé", "Aufzeichnung beendet", "Recording stopped"],
  STORAGE_WARNING: ["Alerte stockage", "Speicherwarnung", "Storage warning"], SYSTEM_WARNING: ["Alerte système", "Systemwarnung", "System warning"],
} satisfies Record<string, [string, string, string]>;
export type Key = keyof typeof d;
export function useLang() {
  const [lang, setLang] = useState<Lang>("fr");
  useEffect(() => { try { const s = localStorage.getItem("ndasi-lang") as Lang; if (LANGS.includes(s)) setLang(s); } catch {} }, []);
  const change = (l: Lang) => { setLang(l); document.documentElement.lang = l; try { localStorage.setItem("ndasi-lang", l); } catch {} };
  const trFor = (l: Lang) => (fr: string, de: string, en: string) => [fr, de, en][LANGS.indexOf(l)]!;
  return { lang, setLang: change, trFor, t: (k: Key) => d[k][LANGS.indexOf(lang)]! };
}
export function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return <div className="row">{LANGS.map((l) => <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}</div>;
}
