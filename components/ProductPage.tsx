"use client";
import { Brand } from "./Icon";
import { LangSwitch, LANGS, useLang } from "./i18n";
import { PRODUCTS } from "../lib/products";
export default function ProductPage({ slug }: { slug: string }) {
  const { lang, setLang, t } = useLang();
  const p = PRODUCTS.find((x) => x.slug === slug)!;
  const i = LANGS.indexOf(lang);
  return <div className="light"><header className="bar"><a className="brand" href="/"><Brand /></a><LangSwitch lang={lang} setLang={setLang} /></header>
    <main><h1>{p.title[i]}</h1><p><small>{t(p.inDemo ? "inDemo" : "planned")}</small></p><p>{p.text[i]}</p><a className="cta" href="/demo">{t("openDemo")}</a>
      <h3>{t("products")}</h3><nav className="grid">{PRODUCTS.map((x) => <a className="card" key={x.slug} href={`/produits/${x.slug}`}>{x.title[i]}</a>)}</nav></main></div>;
}
