"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Feed from "./Feed";
import { LangSwitch, useLang, type Key } from "./i18n";
import { createDemoData } from "../lib/demo-seed";
import { canAccessCamera, toPublicCamera, visibleCameras, visibleEvents } from "../lib/authz";
import { addCamera, addSite, canManageSites } from "../lib/demo-actions";
import { EXAMPLE_PLANS } from "../lib/plans";
import { posterSrc, videoSrc } from "../lib/media";
import Register from "./Register";
import Icon, { Brand } from "./Icon";
import Wizard from "./Wizard";
import Operations, { type LogEntry } from "./Operations";
import CameraSettings, { DEFAULT_CONFIG, type CamConfig } from "./CameraSettings";
import { inviteUser, register, removeUser, shareCamera, type SiteMode } from "../lib/ops";
import { createTicket, visibleTickets, type Ticket } from "../lib/support";
import type { Camera, DemoData } from "../lib/types";

type Mode = "off" | "continuous" | "motion";
interface State { data: DemoData; modes: Record<string, Mode>; deleted: string[]; prices: number[]; tickets: Ticket[]; subs: Record<string, number>; notify: boolean; configs: Record<string, CamConfig>; siteModes: Record<string, SiteMode>; log: LogEntry[]; session: string | null }
const fresh = (): State => ({ data: createDemoData(), modes: {}, deleted: [], prices: EXAMPLE_PLANS.map((p) => p.price), tickets: [], subs: { c1: 1, c2: 2, c3: 0 }, notify: true, configs: {}, siteModes: {}, log: [], session: null });
const STORE = "ndasi-demo-v2";
// The public demo only offers user accounts; there is no admin area.
const NAV: Record<"CUSTOMER" | "VIEWER", Key[]> = {
  CUSTOMER: ["dashboard", "cameras", "install", "operations", "events", "recordings", "sites", "users", "notifications", "subscription", "settings", "support", "more"],
  VIEWER: ["dashboard", "cameras", "events", "recordings", "settings", "more"],
};

export default function Demo() {
  const { lang, setLang, t, trFor } = useLang();
  const L = trFor(lang);
  const [state, setState] = useState<State>(fresh);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<Key>("dashboard");
  const [openId, setOpenId] = useState<string | null>(null);
  const [site, setSite] = useState(""); const [q, setQ] = useState(""); const [grid, setGrid] = useState(true);
  const [type, setType] = useState(""); const [day, setDay] = useState(""); const [recCam, setRecCam] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => { try { const s = localStorage.getItem(STORE); if (s) setState({ ...fresh(), ...JSON.parse(s) }); } catch {} setLoaded(true); }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }, [state, loaded]);

  const { data } = state;
  const userId = state.session ?? "u-c1";
  const user = data.users.find((u) => u.id === userId) ?? data.users.find((u) => u.id === "u-c1")!;
  const nav = NAV[user.role === "VIEWER" ? "VIEWER" : "CUSTOMER"];
  const cams = visibleCameras(user, data);
  const events = visibleEvents(user, data);
  const sites = data.sites.filter((s) => canManageSites(user, s.customerId) || cams.some((c) => c.siteId === s.id) || user.siteIds?.includes(s.id));
  const siteName = (id: string) => data.sites.find((s) => s.id === id)?.name ?? "";
  const cam = (id: string) => data.cameras.find((c) => c.id === id)!;
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang, { timeZone: "Africa/Douala", dateStyle: "short", timeStyle: "short" });
  const mayRecord = user.role !== "VIEWER" || !!user.recordings;
  // At most five tabs; live content first, everything else under "more".
  const tabs = (["dashboard", "cameras", "recordings", "events", "more"] as Key[]).filter((k) => k !== "recordings" || mayRecord);
  const page = nav.includes(tab) && (tab !== "recordings" || user.role !== "VIEWER" || user.recordings) ? tab : "dashboard";
  const go = (k: Key) => { setTab(k); setOpenId(null); setPlaying(null); };
  const switchUser = (id: string | null) => { setState((s) => ({ ...s, session: id })); setSite(""); setQ(""); setType(""); setDay(""); setRecCam(""); go("dashboard"); };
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

  const note = (text: string, customerId = user.customerId!) => (s: State): State => ({ ...s, log: [{ at: new Date().toISOString(), text, customerId }, ...s.log].slice(0, 30) });
  if (!loaded) return <div className="dark" />;
  if (!state.session) return <div className="dark"><p className="notice">{t("notice")}</p><Register lang={lang} setLang={setLang} onSample={() => switchUser("u-c1")}
    onRegister={(n, o, s) => { const r = register(data, n, o, s); setState((st) => ({ ...st, data: r.data, session: r.userId, subs: { ...st.subs, [r.data.users.at(-1)!.customerId!]: 0 } })); go("install"); }} /></div>;

  return <div className="dark">
    <p className="notice">{t("notice")}</p>
    <header className="bar"><a className="brand" href="/"><Brand /></a>
      <button className="avatar" aria-label={t("settings")} onClick={() => go("settings")}>{user.name.slice(0, 1).toUpperCase()}</button></header>
    <main>
      <h2>{page === "more" ? L("Plus", "Mehr", "More") : t(page)}</h2>
      {page === "more" && <div className="menu">{nav.filter((k) => !tabs.includes(k) && k !== "more").map((k) => <button key={k} data-nav={k} onClick={() => go(k)}><Icon name={k} />{t(k)}</button>)}</div>}
      {page === "dashboard" && <>
        <div className={`status-card${online < cams.length ? " warn" : ""}`}><span className="dot"><Icon name="operations" size={30} /></span><div><h3>{cams.length === 0 ? L("Aucune caméra", "Noch keine Kamera", "No camera yet") : online < cams.length ? `${cams.length - online} ${t("offline").toLowerCase()}` : L("Toutes les caméras sont en ligne", "Alle Kameras sind online", "All cameras are online")}</h3><p>{data.customers.find((c) => c.id === user.customerId)?.name}</p></div></div>
        {cams.length === 0 && user.role === "CUSTOMER" && <p><button className="primary" onClick={() => go("install")}>{L("Installer une caméra", "Kamera installieren", "Install a camera")}</button></p>}
        {cams.length > 0 && <div className="grid wide">{cams.slice(0, 2).map((c) => <button className="card tile" key={c.id} onClick={() => { go("cameras"); setOpenId(c.id); }}><Feed cameraId={c.id} offline={c.status === "OFFLINE"} label={c.name} /><span>{c.name}</span><small className={c.status}>{t(c.status === "ONLINE" ? "online" : "offline")}</small></button>)}</div>}
        <div className="grid">{([["total", cams.length], ["online", online], ["offline", cams.length - online], ["open", events.filter((e) => !e.acknowledged).length]] as [Key, number][]).map(([k, v]) => <div className="card stat" key={k}><small>{t(k)}</small><h3>{v}</h3></div>)}</div>
        <h3>{t("perDay")}</h3>{bars(days.map((x) => [x.slice(5), events.filter((e) => e.at.startsWith(x)).length]))}
        <h3>{t("latest")}</h3>{eventList(events.slice(0, 5), false)}</>}
      {page === "install" && <Wizard key={userId} lang={lang} sites={data.sites.filter((s) => s.customerId === user.customerId)} finish={(siteId, name) => { const next = addCamera(data, user, siteId, name); setState((s) => note(`${t("addCam")}: ${name}`)({ ...s, data: next })); go("cameras"); }} />}
      {page === "operations" && <Operations lang={lang} sites={data.sites.filter((s) => s.customerId === user.customerId)} cameras={cams} modes={state.siteModes} log={state.log.filter((e) => e.customerId === user.customerId)}
        setMode={(site, m) => setState((s) => note(`${site.name}: ${m}`)({ ...s, siteModes: { ...s.siteModes, [site.id]: m } }))}
        restart={(c) => setState((s) => note(`Restart (simulation): ${c.name}`)({ ...s, data: { ...s.data, cameras: s.data.cameras.map((x) => x.id === c.id ? { ...x, status: "ONLINE" } : x) } }))} />}
      {page === "cameras" && (openId && cams.some((c) => c.id === openId)
        ? <Detail key={openId + userId} camera={cam(openId)} publicIp={toPublicCamera(user, cam(openId)).ip} site={siteName(cam(openId).siteId)} t={t} mode={state.modes[openId] ?? "motion"}
            canEdit={canAccessCamera(user, cam(openId), "configure")} back={() => setOpenId(null)} others={cams} open={setOpenId}
            setMode={(m) => setState((s) => ({ ...s, modes: { ...s.modes, [openId]: m } }))}
            rename={(name) => setState((s) => ({ ...s, data: { ...s.data, cameras: s.data.cameras.map((c) => c.id === openId ? { ...c, name } : c) } }))}>{canAccessCamera(user, cam(openId), "configure") && <CameraSettings lang={lang} value={state.configs[openId] ?? DEFAULT_CONFIG} change={(v) => setState((s) => ({ ...s, configs: { ...s.configs, [openId]: v } }))} />}{user.role === "CUSTOMER" && <section className="card"><b>{L("Partager cette caméra", "Diese Kamera freigeben", "Share this camera")}</b>
              {data.users.filter((u) => u.role === "VIEWER" && u.customerId === user.customerId).map((u) => <label className="check" key={u.id}><input type="checkbox" data-share={u.name} checked={!!u.cameraIds?.includes(openId)} onChange={(e) => setState((s) => note(`${u.name}: ${e.target.checked ? "+" : "−"} ${cam(openId).name}`)({ ...s, data: shareCamera(s.data, user, u.id, openId, e.target.checked) }))} /> {u.name} <small>{u.recordings ? t("recordings") : L("direct seul", "nur Live", "live only")}</small></label>)}
              <div className="row"><button onClick={() => go("users")}>{L("Inviter quelqu'un", "Person einladen", "Invite someone")}</button></div></section>}{eventList(events.filter((e) => e.cameraId === openId), true)}</Detail>
        : <>
          <div className="row">{select(site, setSite, "sites", sites.map((s) => [s.id, s.name]))}<input placeholder={t("search")} aria-label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
            <button onClick={() => setGrid(!grid)}>{t(grid ? "single" : "grid")}</button></div>
          <div className={grid ? "grid wide" : "stack"}>{filtered.map((c) => <button className="card tile" data-cam={c.id} key={c.id} onClick={() => setOpenId(c.id)}>
            <Feed cameraId={c.id} offline={c.status === "OFFLINE"} label={c.name} /><span>{c.name}</span><small className={c.status}>{t(c.status === "ONLINE" ? "online" : "offline")}</small></button>)}</div>
          {filtered.length === 0 && <p>{t("none")}</p>}
          {user.role !== "VIEWER" && <form className="row" onSubmit={submit((n, x) => addCamera(data, user, x, n))}><b>{t("addCam")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
            <select name="target">{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select><button>{t("add")}</button></form>}</>)}
      {page === "sites" && <><ul className="list">{sites.map((s) => <li key={s.id}><span><b>{s.name}</b><br /><small>{cams.filter((c) => c.siteId === s.id).length} {t("cameras")}</small></span><button onClick={() => { go("cameras"); setSite(s.id); }}>{t("cameras")}</button></li>)}</ul>
        {data.customers.some((c) => canManageSites(user, c.id)) && <form className="row" onSubmit={submit((n, x) => addSite(data, user, x, n))}><b>{t("addSite")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
          <select name="target">{data.customers.filter((c) => canManageSites(user, c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button>{t("add")}</button></form>}</>}
      {page === "events" && <>{select(type, setType, "events", [...new Set(events.map((e) => e.type))].map((x) => [x, t(x)]))}{eventList(events.filter((e) => !type || e.type === type), true)}</>}
      {page === "recordings" && <>
        <div className="row">{select(day, setDay, "date", days.map((x) => [x, x]))}{select(recCam, setRecCam, "cameras", cams.map((c) => [c.id, c.name]))}{select(type, setType, "events", ["MOTION", "PERSON", "RECORDING_STARTED"].map((x) => [x, t(x as Key)]))}</div>
        <p><small>{L("Chronologie 24 h (heure du Cameroun)", "Zeitachse 24 h (Ortszeit Kamerun)", "24 h timeline (Cameroon time)")} · {day || recs[0]?.at.slice(0, 10)}</small></p>
        <div className="timeline">{recs.filter((e) => e.at.slice(0, 10) === (day || recs[0]?.at.slice(0, 10))).map((e) => <button key={e.id} aria-label={fmt(e.at)} title={fmt(e.at)} style={{ left: `${((new Date(e.at).getUTCHours() + 1) % 24) / 24 * 100}%` }} onClick={() => setPlaying(e.id)} />)}</div>
        <div className="row between"><small>00h</small><small>12h</small><small>24h</small></div>
        <p><small>{L("Stockage (exemple)", "Speicher (Beispiel)", "Storage (example)")}: {(recs.length * 0.4).toFixed(1)} / 50 GB</small></p><meter min={0} max={50} value={recs.length * 0.4} />
        <ul className="list">{recs.length === 0 && <li>{t("none")}</li>}{recs.map((e) => <li key={e.id} className="rec"><img className="thumb" src={posterSrc(e.cameraId)} alt="" /><span><b>{cam(e.cameraId).name}</b><br /><small>{fmt(e.at)} · {t(e.type)} · DEMO</small></span>
          <span className="row"><button onClick={() => setPlaying(playing === e.id ? null : e.id)}>{t(playing === e.id ? "pause" : "play")}</button><button onClick={() => setState((s) => ({ ...s, deleted: [...s.deleted, e.id] }))}>{t("del")}</button></span>
          {playing === e.id && <><Feed cameraId={e.cameraId} controls label={`${t("rec")} ${fmt(e.at)}`} /><a className="dl" download={`DEMO-${e.id}.mp4`} href={videoSrc(e.cameraId)}>{t("download")}</a></>}</li>)}</ul></>}
      {page === "users" && <><ul className="list">{data.users.filter((u) => u.customerId === user.customerId).map((u) => <li key={u.id}><span><b>{u.name}</b><br /><small>{u.role === "VIEWER" ? `${visibleCameras(u, data).length} ${t("cameras")} · ${u.recordings ? t("recordings") : L("direct seul", "nur Live", "live only")}` : L("Propriétaire", "Inhaber", "Owner")}</small></span>
        {u.role === "VIEWER" && <span className="row"><button data-as onClick={() => { switchUser(u.id); go("dashboard"); }}>{L("Voir comme", "Ansehen als", "View as")}</button><button onClick={() => setState((s) => ({ ...s, data: removeUser(s.data, user, u.id) }))}>{t("del")}</button></span>}</li>)}</ul>
        <form className="stack card" onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; const v = new FormData(f); try { const next = inviteUser(data, user, String(v.get("name")), v.getAll("cam").map(String), v.get("rec") === "on"); setState((s) => note(`+ ${v.get("name")}`)({ ...s, data: next })); f.reset(); } catch (e) { alert((e as Error).message); } }}>
          <b>{L("Inviter et partager des caméras (simulé, aucun e-mail). Les invités ne peuvent rien modifier.", "Einladen und Kameras freigeben (simuliert, keine E-Mail). Eingeladene können nichts ändern.", "Invite and share cameras (simulated, no e-mail). Guests cannot change anything.")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
          {cams.map((c) => <label className="check" key={c.id}><input type="checkbox" name="cam" value={c.id} /> {c.name}</label>)}
          <label className="check"><input type="checkbox" name="rec" /> {t("recordings")}</label><button>{t("add")}</button></form></>}
      {page === "notifications" && (state.notify ? eventList(events.filter((e) => !e.acknowledged), true) : <p>{t("notifyOff")}</p>)}
      {page === "subscription" && user.customerId && <><div className="grid">{EXAMPLE_PLANS.map((p, i) => { const used = data.cameras.filter((c) => c.customerId === user.customerId).length; const current = state.subs[user.customerId!] === i; const tooSmall = p.max > 0 && used > p.max;
        return <div className="card" key={p.name}><h3>{p.name}</h3><p>{state.prices[i] ? `${state.prices[i]!.toLocaleString("fr-FR")} FCFA` : t("custom")}</p><button aria-pressed={current} disabled={tooSmall} onClick={() => setState((s) => ({ ...s, subs: { ...s.subs, [user.customerId!]: i } }))}>{t(current ? "current" : tooSmall ? "tooSmall" : "choose")}</button></div>; })}</div><p><small>{t("noPayment")}</small></p></>}
      {page === "settings" && <><div className="card"><b>{user.name}</b><br /><small>{data.customers.find((c) => c.id === user.customerId)?.name} · {user.role === "VIEWER" ? L("Invité", "Eingeladen", "Invited") : L("Propriétaire", "Inhaber", "Owner")}</small>
        <div className="row"><button data-logout onClick={() => switchUser(null)}>{L("Se déconnecter", "Abmelden", "Log out")}</button><button data-reset onClick={() => { setState(fresh()); go("dashboard"); }}>{t("reset")}</button></div></div>{user.role === "VIEWER" && <p><button onClick={() => { switchUser(data.users.find((u) => u.customerId === user.customerId && u.role === "CUSTOMER")!.id); go("users"); }}>{L("Revenir au propriétaire (démo)", "Zurück zum Inhaber (Demo)", "Back to owner (demo)")}</button></p>}<label className="check"><input type="checkbox" checked={state.notify} onChange={(e) => setState((s) => ({ ...s, notify: e.target.checked }))} /> {t("notifications")}</label><div className="row"><LangSwitch lang={lang} setLang={setLang} /></div></>}
      {page === "support" && <><p><small>{t("noSend")}</small></p><ul className="list">{visibleTickets(user, state.tickets).length === 0 && <li>{t("none")}</li>}{visibleTickets(user, state.tickets).map((x) => <li key={x.id}><span><b>{x.text}</b><br /><small>{data.customers.find((c) => c.id === x.customerId)?.name}</small></span>{x.closed ? <small>✓ {t("done")}</small> : <button onClick={() => setState((s) => ({ ...s, tickets: s.tickets.map((y) => y.id === x.id ? { ...y, closed: true } : y) }))}>{t("ack")}</button>}</li>)}</ul>
        {user.role === "CUSTOMER" && <form className="row" onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; try { const n = createTicket(user, String(new FormData(f).get("text"))); setState((s) => ({ ...s, tickets: [...s.tickets, n] })); f.reset(); } catch (e) { alert((e as Error).message); } }}><input name="text" required maxLength={500} placeholder={t("support")} /><button>{t("add")}</button></form>}</>}
      <p className="credit">{t("credit")} <a href="https://github.com/intel-iot-devkit/sample-videos">Intel IoT DevKit</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
    </main>
    <nav className="tabs">{tabs.map((k) => <button key={k} data-nav={k} aria-current={k === page || (k === "more" && !tabs.includes(page)) ? "page" : undefined} onClick={() => go(k)}><Icon name={k} /><span>{k === "more" ? L("Plus", "Mehr", "More") : k === "dashboard" ? L("Accueil", "Start", "Home") : k === "recordings" ? L("Vidéos", "Videos", "Videos") : t(k)}</span>
      {k === "events" && events.some((e) => !e.acknowledged) && <i className="count">{events.filter((e) => !e.acknowledged).length}</i>}</button>)}</nav>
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
