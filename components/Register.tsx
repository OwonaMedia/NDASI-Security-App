"use client";
import { Brand } from "./Icon";
import { LangSwitch, useLang, type Lang } from "./i18n";
export default function Register({ lang, setLang, onRegister, onSample }: { lang: Lang; setLang: (l: Lang) => void; onRegister: (name: string, org: string, site: string) => void; onSample: () => void }) {
  const { trFor } = useLang(); const L = trFor(lang);
  return <main className="auth"><div className="row between"><span className="brand"><Brand /></span></div><LangSwitch lang={lang} setLang={setLang} /><h1>{L("Voyez ce qui se passe chez vous.", "See what happens at your place.")}</h1>
    <h2>{L("Créer un compte", "Create account")}</h2>
    <form className="stack" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); try { onRegister(String(f.get("name")), String(f.get("org")), String(f.get("site"))); } catch { alert(L("Veuillez remplir tous les champs.", "Please fill in all fields.")); } }}>
      <input name="name" required maxLength={60} placeholder={L("Votre nom", "Your name")} />
      <input name="org" required maxLength={60} placeholder={L("Entreprise ou foyer", "Business or household")} />
      <input name="site" required maxLength={60} placeholder={L("Premier site, ex. Yaoundé Centre", "First site, e.g. Yaoundé Centre")} />
      <button className="primary">{L("S'inscrire (démo)", "Register (demo)")}</button>
    </form>
    <button onClick={onSample}>{L("Voir un compte exemple", "View a sample account")}</button>
    <p><small>{L("Démo : aucun mot de passe, rien n'est envoyé. Les données restent dans ce navigateur.", "Demo: no password, nothing is sent. Data stays in this browser.")}</small></p>
  </main>;
}
