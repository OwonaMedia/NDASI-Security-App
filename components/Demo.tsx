"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Feed from "./Feed";
import { LangSwitch, useLang, type Key } from "./i18n";
import { createDemoData } from "../lib/demo-seed";
import { canAccessCamera, toPublicCamera, visibleCameras, visibleEvents } from "../lib/authz";
import { addCamera, addSite, canManageSites } from "../lib/demo-actions";
import { EXAMPLE_PLANS } from "../lib/plans";
import { videoSrc } from "../lib/media";
import { createTicket, visibleTickets, type Ticket } from "../lib/support";
import type { Camera, DemoData, Role } from "../lib/types";

type Mode = "off" | "continuous" | "motion";
interface State { data: DemoData; modes: Record<string, Mode>; deleted: string[]; prices: number[]; tickets: Ticket[]; subs: Record<string, number>; notify: boolean }
const fresh = (): State => ({ data: createDemoData(), modes: {}, deleted: [], prices: EXAMPLE_PLANS.map((p) => p.price), tickets: [], subs: { c1: 1, c2: 2, c3: 0 }, notify: true });
const STORE = "ndasi-demo-v1";
const NAV: Record<Role, Key[]> = {
  CUSTOMER: ["dashboard", "cameras", "sites", "events", "recordings", "users", "notifications", "subscription", "settings", "support"],
  VIEWER: ["dashboard", "cameras", "events"],
  INSTALLER: ["cameras", "sites", "events"],
  ADMIN: ["dashboard", "customers", "cameras", "sites", "events", "plans", "support", "system"],
  SUPER_ADMIN: ["dashboard", "customers", "cameras", "sites", "events", "recordings", "users", "plans", "support", "system"],
};

export default function Demo() {
  const { lang, setLang, t } = useLang();
  const [state, setState] = useState<State>(fresh);
  const [loaded, setLoaded] = useState(false);
  const [userId, setUserId] = useState("u-c1");
  const [tab, setTab] = useState<Key>("dashboard");
  const [openId, setOpenId] = useState<string | null>(null);
  const [site, setSite] = useState(""); const [q, setQ] = useState(""); const [grid, setGrid] = useState(true);
  const [type, setType] = useState(""); const [day, setDay] = useState(""); const [recCam, setRecCam] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => { try { const s = localStorage.getItem(STORE); if (s) setState({ ...fresh(), ...JSON.parse(s) }); } catch {} setLoaded(true); }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }, [state, loaded]);

  const { data } = state;
  const user = data.users.find((u) => u.id === userId)!;
  const cams = visibleCameras(user, data);
  const events = visibleEvents(user, data);
  const sites = data.sites.filter((s) => canManageSites(user, s.customerId) || cams.some((c) => c.siteId === s.id) || user.siteIds?.includes(s.id));
  const siteName = (id: string) => data.sites.find((s) => s.id === id)?.name ?? "";
  const cam = (id: string) => data.cameras.find((c) => c.id === id)!;
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang, { timeZone: "Africa/Douala", dateStyle: "short", timeStyle: "short" });
  const page = NAV[user.role].includes(tab) ? tab : NAV[user.role][0]!;
  const go = (k: Key) => { setTab(k); setOpenId(null); setPlaying(null); };
  const switchUser = (id: string) => { setUserId(id); setSite(""); setQ(""); setType(""); setDay(""); setRecCam(""); go("dashboard"); };
  const filtered = cams.filter((c) => (!site || c.siteId === site) && c.name.toLowerCase().includes(q.toLowerCase()));
  const days = [...new Set(events.map((e) => e.at.slice(0, 10)))].sort();
  const recs = events.filter((e) => (e.type === "MOTION" || e.type === "PERSON" || e.type === "RECORDING_STARTED") && !state.deleted.includes(e.id)
    && canAccessCamera(user, cam(e.cameraId), "recordings") && (!day || e.at.startsWith(day)) && (!recCam || e.cameraId === recCam) && (!type || e.type === type));
  const submit = (fn: (name: string, target: string) => DemoData) => (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault(); const form = ev.currentTarget; const f = new FormData(form);
    try { const next = fn(String(f.get("name")), String(f.get("target"))); setState((s) => ({ ...s, data: next })); form.reset(); } catch (e) { alert((e as Error).message); }
  };
  const select = (value: string, set: (v: string) => void, label: Key, opts: [string, string][]) =>
    <label>{t(label)} <select value={value} onChange={(e) => set(e.target.value)}><option value="">{t("all")}</option>{opts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>;
  const eventList = (list: typeof events, actions: boolean) => <ul className="list">{list.length === 0 && <li>{t("none")}</li>}{list.map((e) =>
    <li key={e.id}><span><b>{t(e.type)}</b><br /><small>{fmt(e.at)} · {cam(e.cameraId).name}</small></span>
      {e.acknowledged ? <small>✓ {t("done")}</small> : actions && user.role !== "VIEWER" ? <button onClick={() => setState((s) => ({ ...s, data: { ...s.data, events: s.data.events.map((x) => x.id === e.id ? { ...x, acknowledged: true } : x) } }))}>{t("ack")}</button> : <small>● {t("open")}</small>}</li>)}</ul>;
  const bars = (items: [string, number][]) => { const max = Math.max(1, ...items.map((i) => i[1])); return <div className="bars">{items.map(([l, v]) => <div key={l}><span>{v}</span><i style={{ height: `${(v / max) * 90}px` }} /><small>{l}</small></div>)}</div>; };
  const online = cams.filter((c) => c.status === "ONLINE").length;

  return <div className="dark">
    <p className="notice">{t("notice")}</p>
    <header className="bar"><a href="/"><b>NDASI Security</b></a>
      <label>{t("view")} <select aria-label="role" value={userId} onChange={(e) => switchUser(e.target.value)}>{data.users.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</select></label>
      <LangSwitch lang={lang} setLang={setLang} />
      <button onClick={() => { setState(fresh()); switchUser(userId); }}>{t("reset")}</button></header>
    <nav className="row">{NAV[user.role].map((k) => <button key={k} data-nav={k} aria-pressed={k === page} onClick={() => go(k)}>{t(k)}</button>)}</nav>
    <main>
      <h2>{t(page)}</h2>
      {page === "dashboard" && <>
        <div className="grid">{([["total", cams.length], ["online", online], ["offline", cams.length - online], ["open", events.filter((e) => !e.acknowledged).length]] as [Key, number][]).map(([k, v]) => <div className="card" key={k}><small>{t(k)}</small><h3>{v}</h3></div>)}</div>
        <h3>{t("perDay")}</h3>{bars(days.map((x) => [x.slice(5), events.filter((e) => e.at.startsWith(x)).length]))}
        <h3>{t("latest")}</h3>{eventList(events.slice(0, 5), false)}</>}
      {page === "cameras" && (openId && cams.some((c) => c.id === openId)
        ? <Detail key={openId + userId} camera={cam(openId)} publicIp={toPublicCamera(user, cam(openId)).ip} site={siteName(cam(openId).siteId)} t={t} mode={state.modes[openId] ?? "motion"}
            canEdit={canAccessCamera(user, cam(openId), "configure")} back={() => setOpenId(null)} others={cams} open={setOpenId}
            setMode={(m) => setState((s) => ({ ...s, modes: { ...s.modes, [openId]: m } }))}
            rename={(name) => setState((s) => ({ ...s, data: { ...s.data, cameras: s.data.cameras.map((c) => c.id === openId ? { ...c, name } : c) } }))}>{eventList(events.filter((e) => e.cameraId === openId), true)}</Detail>
        : <>
          <div className="row">{select(site, setSite, "sites", sites.map((s) => [s.id, s.name]))}<input placeholder={t("search")} aria-label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
            <button onClick={() => setGrid(!grid)}>{t(grid ? "single" : "grid")}</button></div>
          <div className={grid ? "grid wide" : "stack"}>{filtered.map((c) => <button className="card tile" data-cam={c.id} key={c.id} onClick={() => setOpenId(c.id)}>
            <Feed cameraId={c.id} offline={c.status === "OFFLINE"} label={c.name} /><span>{c.name}</span><small className={c.status}>● {t(c.status === "ONLINE" ? "online" : "offline")}</small></button>)}</div>
          {filtered.length === 0 && <p>{t("none")}</p>}
          {sites.some((s) => canManageSites(user, s.customerId) || user.siteIds?.includes(s.id)) && user.role !== "VIEWER" && <form className="row" onSubmit={submit((n, x) => addCamera(data, user, x, n))}><b>{t("addCam")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
            <select name="target">{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><button>{t("add")}</button></form>}</>)}
      {page === "sites" && <><ul className="list">{sites.map((s) => <li key={s.id}><span><b>{s.name}</b><br /><small>{cams.filter((c) => c.siteId === s.id).length} {t("cameras")}</small></span><button onClick={() => { go("cameras"); setSite(s.id); }}>{t("cameras")}</button></li>)}</ul>
        {data.customers.some((c) => canManageSites(user, c.id)) && <form className="row" onSubmit={submit((n, x) => addSite(data, user, x, n))}><b>{t("addSite")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
          <select name="target">{data.customers.filter((c) => canManageSites(user, c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button>{t("add")}</button></form>}</>}
      {page === "events" && <>{select(type, setType, "events", [...new Set(events.map((e) => e.type))].map((x) => [x, t(x)]))}{eventList(events.filter((e) => !type || e.type === type), true)}</>}
      {page === "recordings" && <>
        <div className="row">{select(day, setDay, "date", days.map((x) => [x, x]))}{select(recCam, setRecCam, "cameras", cams.map((c) => [c.id, c.name]))}{select(type, setType, "events", ["MOTION", "PERSON", "RECORDING_STARTED"].map((x) => [x, t(x as Key)]))}</div>
        <ul className="list">{recs.length === 0 && <li>{t("none")}</li>}{recs.map((e) => <li key={e.id} className="rec"><span><b>{cam(e.cameraId).name}</b><br /><small>{fmt(e.at)} · {t(e.type)} · DEMO</small></span>
          <span className="row"><button onClick={() => setPlaying(playing === e.id ? null : e.id)}>{t(playing === e.id ? "pause" : "play")}</button><button onClick={() => setState((s) => ({ ...s, deleted: [...s.deleted, e.id] }))}>{t("del")}</button></span>
          {playing === e.id && <><Feed cameraId={e.cameraId} controls label={`${t("rec")} ${fmt(e.at)}`} /><a className="dl" download={`DEMO-${e.id}.mp4`} href={videoSrc(e.cameraId)}>{t("download")}</a></>}</li>)}</ul></>}
      {page === "users" && <ul className="list">{data.users.filter((u) => user.role === "SUPER_ADMIN" || u.customerId === user.customerId).map((u) => <li key={u.id}><span><b>{u.name}</b><br /><small>{t("role")}: {u.role}</small></span><small>{visibleCameras(u, data).length} {t("cameras")}</small></li>)}</ul>}
      {page === "notifications" && (state.notify ? eventList(events.filter((e) => !e.acknowledged), true) : <p>{t("notifyOff")}</p>)}
      {page === "subscription" && user.customerId && <><div className="grid">{EXAMPLE_PLANS.map((p, i) => { const used = data.cameras.filter((c) => c.customerId === user.customerId).length; const current = state.subs[user.customerId!] === i; const tooSmall = p.max > 0 && used > p.max;
        return <div className="card" key={p.name}><h3>{p.name}</h3><p>{state.prices[i] ? `${state.prices[i]!.toLocaleString("fr-FR")} FCFA` : t("custom")}</p><button aria-pressed={current} disabled={tooSmall} onClick={() => setState((s) => ({ ...s, subs: { ...s.subs, [user.customerId!]: i } }))}>{t(current ? "current" : tooSmall ? "tooSmall" : "choose")}</button></div>; })}</div><p><small>{t("noPayment")}</small></p></>}
      {page === "settings" && <><label><input type="checkbox" checked={state.notify} onChange={(e) => setState((s) => ({ ...s, notify: e.target.checked }))} /> {t("notifications")}</label><div className="row"><LangSwitch lang={lang} setLang={setLang} /></div></>}
      {page === "support" && <><p><small>{t("noSend")}</small></p><ul className="list">{visibleTickets(user, state.tickets).length === 0 && <li>{t("none")}</li>}{visibleTickets(user, state.tickets).map((x) => <li key={x.id}><span><b>{x.text}</b><br /><small>{data.customers.find((c) => c.id === x.customerId)?.name}</small></span>{x.closed ? <small>✓ {t("done")}</small> : <button onClick={() => setState((s) => ({ ...s, tickets: s.tickets.map((y) => y.id === x.id ? { ...y, closed: true } : y) }))}>{t("ack")}</button>}</li>)}</ul>
        {user.role === "CUSTOMER" && <form className="row" onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; try { const n = createTicket(user, String(new FormData(f).get("text"))); setState((s) => ({ ...s, tickets: [...s.tickets, n] })); f.reset(); } catch (e) { alert((e as Error).message); } }}><input name="text" required maxLength={500} placeholder={t("support")} /><button>{t("add")}</button></form>}</>}
      {page === "customers" && <ul className="list">{data.customers.map((c) => <li key={c.id}><b>{c.name}</b><small>{data.sites.filter((s) => s.customerId === c.id).length} {t("sites")} · {data.cameras.filter((x) => x.customerId === c.id).length} {t("cameras")}</small></li>)}</ul>}
      {page === "plans" && <ul className="list">{EXAMPLE_PLANS.map((p, i) => <li key={p.name}><b>{p.name} (DEMO)</b><label><input type="number" min={0} aria-label={p.name} value={state.prices[i]} onChange={(e) => setState((s) => ({ ...s, prices: s.prices.map((v, j) => j === i ? Math.max(0, Number(e.target.value)) : v) }))} /> FCFA</label></li>)}</ul>}
      {page === "system" && <ul className="list">{["API", "PostgreSQL", "LiveKit", "MediaMTX", "TURN", "Edge Gateway"].map((s) => <li key={s}><b>{s}</b><small>{t("noconf")}</small></li>)}</ul>}
      <p className="credit">{t("credit")} <a href="https://github.com/intel-iot-devkit/sample-videos">Intel IoT DevKit</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
    </main>
  </div>;
}

function Detail({ camera: c, publicIp, site, t, mode, setMode, canEdit, rename, back, others, open, children }: { camera: Camera; publicIp?: string; site: string; t: (k: Key) => string; mode: Mode; setMode: (m: Mode) => void; canEdit: boolean; rename: (n: string) => void; back: () => void; others: Camera[]; open: (id: string) => void; children: React.ReactNode }) {
  const [view, setView] = useState({ pan: 0, tilt: 0, zoom: 1 });
  const box = useRef<HTMLDivElement>(null);
  const off = c.status === "OFFLINE";
  const move = (pan: number, tilt: number, z = 0) => setView((v) => ({ pan: v.pan + pan, tilt: v.tilt + tilt, zoom: Math.min(3, Math.max(1, v.zoom + z)) }));
  const snapshot = () => {
    const v = box.current!.querySelector("video")!; const cv = document.createElement("canvas"); cv.width = v.videoWidth || 640; cv.height = v.videoHeight || 360;
    const g = cv.getContext("2d")!; g.drawImage(v, 0, 0, cv.width, cv.height); g.fillStyle = "#fff"; g.font = "bold 22px monospace"; g.fillText("DEMO", 12, 30);
    const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = `DEMO-${c.id}.png`; a.click(); };
  return <>
    <div className="row"><button onClick={back}>← {t("back")}</button><select aria-label={t("cameras")} value={c.id} onChange={(e) => open(e.target.value)}>{others.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div ref={box} className="player"><Feed cameraId={c.id} offline={off} label={c.name} {...view} /></div>
    <div className="row"><button onClick={() => { const el = box.current!; if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); else (el.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.(); }}>{t("full")}</button><button disabled={off} onClick={snapshot}>{t("snapshot")}</button></div>
    {canEdit && <div className="row"><b>{t("ptz")}</b>{([["←", -30, 0, 0], ["→", 30, 0, 0], ["↑", 0, -20, 0], ["↓", 0, 20, 0], ["+", 0, 0, 0.25], ["−", 0, 0, -0.25]] as const).map(([l, x, y, z]) => <button key={l} disabled={off} onClick={() => move(x, y, z)}>{l}</button>)}</div>}
    {canEdit && <div className="row"><label>{t("name")} <input value={c.name} maxLength={60} onChange={(e) => rename(e.target.value)} /></label>
      <label>{t("rec")} <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>{(["off", "continuous", "motion"] as const).map((m) => <option key={m} value={m}>{t(m)}</option>)}</select></label></div>}
    <p><small>{site} · {c.manufacturer} {c.model} · {c.serial} · {c.resolution} · {c.protocol}{publicIp ? ` · IP ${publicIp}` : ""} · {t("rec")}: {t(mode)}</small></p>
    <h3>{t("events")}</h3>{children}
  </>;
}
