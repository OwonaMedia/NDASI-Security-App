"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Feed from "./Feed";
import Wall from "./Wall";
import type { Layout } from "../lib/wall";
import { Brand } from "./Icon";
import { LangSwitch, useLang } from "./i18n";

interface Cam { id: string; name: string; site: string; owner?: string; recordings?: boolean }
interface Me { user: { name: string }; organization: string | null; sites: { id: string; name: string }[]; cameras: Cam[]; shared: Cam[]; guests: { user_id: string; name: string; email: string; camera_id: string; camera: string; recordings: boolean }[] }
const clip = (id: string) => `cam${(parseInt(id.slice(0, 4), 16) % 15) + 1}`;

export default function Account() {
  const { lang, setLang, trFor } = useLang(); const L = trFor(lang);
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "off" | "auth" | "in">("loading");
  const [login, setLogin] = useState(false); const [layout, setLayout] = useState<Layout>("4"); const [msg, setMsg] = useState(""); const [link, setLink] = useState(""); const [invite, setInvite] = useState("");
  const call = async (path: string, body?: unknown) => {
    const r = await fetch(`/api/${path}`, body === undefined ? undefined : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { status: r.status, data: await r.json().catch(() => ({ error: "SERVER_ERROR" })) };
  };
  const load = useCallback(async () => {
    try { const r = await call("me"); if (r.status === 200) { setMe(r.data); setState("in"); } else if (r.status === 401) { setMe(null); setState("auth"); } else setState("off"); } catch { setState("off"); }
  }, []);
  // The invitation token travels in the URL fragment, so it never reaches server logs.
  useEffect(() => { setInvite(new URLSearchParams(location.hash.slice(1)).get("invite") ?? ""); load(); }, [load]);
  const errors: Record<string, string> = {
    BAD_CREDENTIALS: L("E-mail ou mot de passe incorrect.", "E-Mail oder Passwort falsch.", "Wrong e-mail or password."),
    EMAIL_TAKEN: L("Cet e-mail a déjà un compte.", "Für diese E-Mail gibt es schon ein Konto.", "This e-mail already has an account."),
    WEAK_PASSWORD: L("Mot de passe : au moins 10 caractères.", "Passwort: mindestens 10 Zeichen.", "Password: at least 10 characters."),
    INVITE_INVALID: L("Invitation non valable ou déjà utilisée.", "Einladung ungültig oder schon benutzt.", "Invitation invalid or already used."),
    TOO_MANY_ATTEMPTS: L("Trop d'essais. Réessayez plus tard.", "Zu viele Versuche. Bitte später erneut.", "Too many attempts. Try later."),
  };
  const send = async (path: string, body: unknown) => { setMsg(""); const r = await call(path, body); if (r.status >= 400) { setMsg(errors[r.data.error] ?? `${L("Erreur", "Fehler", "Error")}: ${r.data.error}`); return null; } await load(); return r.data; };
  const form = (fn: (f: FormData) => Promise<unknown>) => async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const el = e.currentTarget; if (await fn(new FormData(el))) el.reset(); };
  const accept = async () => { if (await send("invitations/accept", { invite })) { setInvite(""); history.replaceState(null, "", location.pathname); } };
  const tile = (c: Cam, extra: React.ReactNode) => <div className="card" key={c.id} data-camera={c.name}><Feed cameraId={clip(c.id)} label={c.name} /><b>{c.name}</b><br /><small>{c.site}{c.owner ? ` · ${c.owner}` : ""}</small>{extra}</div>;

  return <div className="dark" style={{ paddingBottom: 24 }}><p className="notice">{L("Comptes réels. Les images restent des vidéos d'exemple (aucune caméra raccordée).", "Echte Konten. Die Bilder sind weiter Beispielvideos (keine Kamera angeschlossen).", "Real accounts. Footage is still sample video (no camera connected).")}</p>
    <header className="bar"><span className="brand"><Brand /></span><LangSwitch lang={lang} setLang={setLang} />{state === "in" && <button data-logout onClick={() => send("logout", {})}>{L("Se déconnecter", "Abmelden", "Log out")}</button>}</header>
    <main>
      {msg && <p role="alert" className="OFFLINE">{msg}</p>}
      {state === "off" && <div className="card"><h3>{L("NON CONFIGURÉ", "NICHT KONFIGURIERT", "NOT CONFIGURED")}</h3><p>{L("La base de données n'est pas encore reliée.", "Die Datenbank ist noch nicht verbunden oder nicht erreichbar.", "The database is not connected or unreachable.")}</p><a className="cta" href="/demo/app">Demo</a></div>}
      {state === "auth" && <div className="auth">
        <h2>{invite ? L("Vous êtes invité", "Du bist eingeladen", "You are invited") : login ? L("Connexion", "Anmelden", "Sign in") : L("Créer un compte", "Konto erstellen", "Create account")}</h2>
        <form className="stack" key={String(login)} onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); const ok = await send(login ? "login" : "register", login ? f : { ...f, invite: invite || undefined }); if (ok && !login && invite) { setInvite(""); history.replaceState(null, "", location.pathname); } }}>
          {!login && <input name="name" required maxLength={60} autoComplete="name" placeholder={L("Votre nom", "Dein Name", "Your name")} />}
          {!login && !invite && <input name="organization" required maxLength={60} placeholder={L("Entreprise ou foyer", "Firma oder Haushalt", "Business or household")} />}
          <input name="email" type="email" required autoComplete="email" placeholder="E-mail" />
          <input name="password" type="password" required minLength={login ? 1 : 10} autoComplete={login ? "current-password" : "new-password"} placeholder={L("Mot de passe", "Passwort", "Password")} />
          <button className="primary">{login ? L("Se connecter", "Anmelden", "Sign in") : L("S'inscrire", "Registrieren", "Register")}</button>
        </form>
        <button onClick={() => { setLogin(!login); setMsg(""); }}>{login ? L("Créer un compte", "Neues Konto", "New account") : L("J'ai déjà un compte", "Ich habe schon ein Konto", "I already have an account")}</button></div>}
      {state === "in" && me && <>
        <h2>{me.user.name}</h2>
        {invite && <div className="card"><p>{L("Une invitation vous attend.", "Eine Einladung wartet.", "An invitation is waiting.")}</p><button className="primary" data-accept onClick={accept}>{L("Accepter", "Annehmen", "Accept")}</button></div>}
        {me.shared.length > 0 && <><h3>{L("Partagées avec moi", "Für mich freigegeben", "Shared with me")}</h3><div className="grid wide">{me.shared.map((c) => tile(c, <div className="row"><small>{c.recordings ? L("Direct + enregistrements", "Live + Aufzeichnungen", "Live + recordings") : L("Direct seulement", "Nur Live", "Live only")}</small><button onClick={() => send("shares/leave", { cameraId: c.id })}>{L("Retirer", "Entfernen", "Remove")}</button></div>))}</div></>}
        {me.organization && <>
          <h3>{me.organization}: {L("mes caméras", "meine Kameras", "my cameras")}</h3>
          <Wall lang={lang} layout={layout} setLayout={setLayout} cameras={me.cameras.map((c) => ({ id: c.id, feed: clip(c.id), name: c.name }))} />
          <form className="stack card" data-form="site" onSubmit={form((f) => send("sites", { name: f.get("name") }))}><b>{L("Ajouter un site", "Standort hinzufügen", "Add site")}</b><input name="name" required maxLength={60} placeholder="Yaoundé Centre" /><button>{L("Ajouter", "Hinzufügen", "Add")}</button></form>
          {me.sites.length > 0 && <form className="stack card" data-form="camera" onSubmit={form((f) => send("cameras", { siteId: f.get("site"), name: f.get("name") }))}><b>{L("Ajouter une caméra (exemple)", "Kamera anlegen (Beispielbild)", "Add camera (sample footage)")}</b><select name="site">{me.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><input name="name" required maxLength={60} placeholder={L("Entrée", "Eingang", "Entrance")} /><button>{L("Ajouter", "Hinzufügen", "Add")}</button></form>}
          {me.cameras.length > 0 && <form className="stack card" data-form="invite" onSubmit={form(async (f) => { const r = await send("invitations", { cameraIds: f.getAll("cam"), recordings: f.get("rec") === "on" }); if (r) setLink(`${location.origin}/compte/app#invite=${r.invite}`); return r; })}>
            <b>{L("Partager des caméras", "Kameras freigeben", "Share cameras")}</b><small>{L("Les invités peuvent seulement regarder.", "Eingeladene können nur ansehen.", "Guests can only watch.")}</small>
            {me.cameras.map((c) => <label className="check" key={c.id}><input type="checkbox" name="cam" value={c.id} /> {c.name}</label>)}
            <label className="check"><input type="checkbox" name="rec" /> {L("Aussi les enregistrements", "Auch Aufzeichnungen", "Also recordings")}</label><button className="primary">{L("Créer un lien", "Einladungslink erstellen", "Create link")}</button>
            {link && <><input readOnly aria-label="invite-link" value={link} onFocus={(e) => e.target.select()} /><button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => setMsg("✓")).catch(() => {})}>{L("Copier", "Kopieren", "Copy")}</button><small>{L("Valable 7 jours, une seule fois. Envoyez-le vous-même (WhatsApp, SMS…).", "7 Tage gültig, einmal nutzbar. Selbst verschicken (WhatsApp, SMS …).", "Valid 7 days, single use. Send it yourself.")}</small></>}
          </form>}
          {me.guests.length > 0 && <><h3>{L("Accès accordés", "Erteilte Zugriffe", "Granted access")}</h3><ul className="list">{me.guests.map((g) => <li key={g.user_id + g.camera_id}><span><b>{g.name}</b><br /><small>{g.email} · {g.camera}</small></span><button data-revoke onClick={() => send("shares/revoke", { cameraId: g.camera_id, userId: g.user_id })}>{L("Révoquer", "Entziehen", "Revoke")}</button></li>)}</ul></>}
        </>}
      </>}
    </main></div>;
}
