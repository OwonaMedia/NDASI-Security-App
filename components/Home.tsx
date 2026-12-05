"use client";
import Feed from "./Feed";
import Icon, { Brand } from "./Icon";
import { LangSwitch, LANGS, useLang } from "./i18n";
import { PRODUCTS } from "../lib/products";
import { EXAMPLE_PLANS } from "../lib/plans";
export default function Home() {
  const { lang, setLang, t } = useLang();
  return <div className="light">
    <header className="bar"><span className="brand"><Brand /></span><LangSwitch lang={lang} setLang={setLang} /></header>
    <main>
      <section className="hero"><div><h1>{t("slogan")}</h1><p>{t("intro")}</p><a className="cta" href="/demo">{t("openDemo")}</a> <a href="/compte">{t("account")}</a></div>
        <Feed cameraId="cam2" label="Sample" /></section>
      <h2>{t("features")}</h2><div className="grid">{([["f1", "cameras"], ["f2", "events"], ["f3", "users"], ["f4", "sites"]] as const).map(([k, i]) => <div className="card" key={k}><Icon name={i} /><br /><b>{t(k)}</b></div>)}</div>
      <h2>{t("products")}</h2><nav className="grid">{PRODUCTS.map((p) => <a className="card" key={p.slug} href={`/produits/${p.slug}`}>{p.title[LANGS.indexOf(lang)]}</a>)}</nav>
      <h2>{t("pricing")}</h2><div className="grid">{EXAMPLE_PLANS.map((p) => <div className={`card plan${p.name === "BUSINESS" ? " pick" : ""}`} key={p.name}><h3>{p.name}</h3><p>{p.max ? `${t("upTo")} ${p.max} ${t("cameras").toLowerCase()}` : t("custom")}</p><b>{p.price ? `${p.price.toLocaleString(lang === "en" ? "en-GB" : "fr-FR")} FCFA / ${t("month")}` : t("custom")}</b></div>)}</div>
      <h2>{t("faq")}</h2><details><summary>{t("q1")}</summary><p>{t("a1")}</p></details><details><summary>{t("q2")}</summary><p>{t("a2")}</p></details>
      <p className="credit">{t("credit")} <a href="https://github.com/intel-iot-devkit/sample-videos">Intel IoT DevKit</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
    </main>
  </div>;
}
