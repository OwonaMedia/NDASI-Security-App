"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Feed from "./Feed";
import { LangSwitch, useLang, type Key, type Lang } from "./i18n";
import { createDemoData } from "../lib/demo-seed";
import { canAccessCamera, toPublicCamera, visibleCameras, visibleEvents } from "../lib/authz";
import { addCamera, addSite, canManageSites, removeCamera, removeSite } from "../lib/demo-actions";
import { atLimit, EXAMPLE_PLANS } from "../lib/plans";
import { addEvent, alerts, canDetect, localDay, localHour, makeEvent, setStatus, type RecMode } from "../lib/sim";
import { posterSrc, videoSrc } from "../lib/media";
import Register from "./Register";
import Wall from "./Wall";
import type { Layout } from "../lib/wall";
import Icon, { Brand } from "./Icon";
import Wizard from "./Wizard";
import Operations, { type LogEntry } from "./Operations";
import CameraSettings, { DEFAULT_CONFIG, type CamConfig } from "./CameraSettings";
import { inviteUser, register, removeUser, shareCamera, type SiteMode } from "../lib/ops";
import { createTicket, visibleTickets, type Ticket } from "../lib/support";
import type { Camera, CameraEvent, DemoData, EventType } from "../lib/types";

type Mode = RecMode;
interface State { data: DemoData; modes: Record<string, Mode>; deleted: string[]; prices: number[]; tickets: Ticket[]; subs: Record<string, number>; notify: boolean; configs: Record<string, CamConfig>; siteModes: Record<string, SiteMode>; log: LogEntry[]; session: string | null; layout: Layout; checks: Record<string, string> }
const fresh = (): State => ({ data: createDemoData(Date.now()), modes: {}, deleted: [], prices: EXAMPLE_PLANS.map((p) => p.price), tickets: [], subs: { c1: 1, c2: 2, c3: 1 }, notify: true, configs: {}, siteModes: {}, log: [], session: null, layout: "4", checks: {} });
const STORE = "ndasi-demo-v4";
const MODE_NAMES: Record<SiteMode, [string, string]> = { home: ["Présent", "Home"], away: ["Absent", "Away"], night: ["Nuit", "Night"], off: ["Désactivé", "Disarmed"] };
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
  const [site, setSite] = useState(""); const [q, setQ] = useState("");
  const [type, setType] = useState(""); const [day, setDay] = useState(""); const [recCam, setRecCam] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  const [toast, setToast] = useState<CameraEvent | null>(null);
  const [restarting, setRestarting] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  const latest = useRef<State | null>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { try { const s = localStorage.getItem(STORE); if (s) setState({ ...fresh(), ...JSON.parse(s) }); } catch {} setLoaded(true); }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }, [state, loaded]);

  latest.current = state;
  const { data } = state;
  const userId = state.session ?? "u-c1";
  const user = data.users.find((u) => u.id === userId) ?? data.users.find((u) => u.id === "u-c1")!;
  const nav = NAV[user.role === "VIEWER" ? "VIEWER" : "CUSTOMER"];
  const cams = visibleCameras(user, data);
  const events = visibleEvents(user, data);
  const sites = data.sites.filter((s) => canManageSites(user, s.customerId) || cams.some((c) => c.siteId === s.id) || user.siteIds?.includes(s.id));
  const siteName = (id: string) => data.sites.find((s) => s.id === id)?.name ?? "";
  const cam = (id: string) => data.cameras.find((c) => c.id === id)!;
  const locale = lang === "en" ? "en-GB" : "fr-FR";
  const fmt = (iso: string) => {
    const time = new Date(iso).toLocaleTimeString(locale, { timeZone: "Africa/Douala", hour: "2-digit", minute: "2-digit" });
    const ago = Math.round((Date.parse(localDay(new Date().toISOString())) - Date.parse(localDay(iso))) / 86400_000);
    return `${ago === 0 ? L("Aujourd'hui", "Today") : ago === 1 ? L("Hier", "Yesterday") : new Date(iso).toLocaleDateString(locale, { timeZone: "Africa/Douala", day: "numeric", month: "short" })}, ${time}`;
  };
  const config = (id: string) => state.configs[id] ?? DEFAULT_CONFIG;
  const recMode = (id: string): Mode => state.modes[id] ?? "motion";
  const recording = (id: string) => recMode(id) === "continuous";
  const mayRecord = user.role !== "VIEWER" || !!user.recordings;
  // At most five tabs; live content first, everything else under "more".
  const tabs = (["dashboard", "cameras", "recordings", "events", "more"] as Key[]).filter((k) => k !== "recordings" || mayRecord);
  const page = nav.includes(tab) && (tab !== "recordings" || user.role !== "VIEWER" || user.recordings) ? tab : "dashboard";
  const go = (k: Key) => { setTab(k); setOpenId(null); setPlaying(null); window.scrollTo(0, 0); };
  const openCam = (id: string) => { go("cameras"); setOpenId(id); setToast(null); };
  const switchUser = (id: string | null) => { setToast(null); setState((s) => ({ ...s, session: id })); setSite(""); setQ(""); setType(""); setDay(""); setRecCam(""); go("dashboard"); };
  const filtered = cams.filter((c) => (!site || c.siteId === site) && c.name.toLowerCase().includes(q.toLowerCase()));
  const days = [...new Set(events.map((e) => localDay(e.at)))].sort();
  const recs = events.filter((e) => (e.type === "MOTION" || e.type === "PERSON" || e.type === "RECORDING_STARTED") && !state.deleted.includes(e.id) && e.recorded !== false
    && canAccessCamera(user, cam(e.cameraId), "recordings") && (!day || localDay(e.at) === day) && (!recCam || e.cameraId === recCam) && (!type || e.type === type));
  const submit = (fn: (name: string, target: string) => DemoData) => (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault(); const form = ev.currentTarget; const f = new FormData(form);
    try { const next = fn(String(f.get("name")), String(f.get("target"))); setState((s) => ({ ...s, data: next })); form.reset(); } catch (e) { alert((e as Error).message); }
  };
  const select = (value: string, set: (v: string) => void, label: Key, opts: [string, string][]) =>
    <label>{t(label)} <select value={value} onChange={(e) => set(e.target.value)}><option value="">{t("all")}</option>{opts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>;
  const ack = (ids: string[]) => setState((s) => ({ ...s, data: { ...s.data, events: s.data.events.map((x) => ids.includes(x.id) ? { ...x, acknowledged: true } : x) } }));
  const eventList = (list: typeof events, actions: boolean) => <ul className="list">{list.length === 0 && <li>{t("none")}</li>}{list.slice(0, 60).map((e) =>
    <li key={e.id} data-event={e.type}><button className="shot" aria-label={`${L("Ouvrir", "Open")} ${cam(e.cameraId).name}`} onClick={() => openCam(e.cameraId)}><img className="thumb" src={posterSrc(e.cameraId)} alt="" /></button><span><b>{t(e.type)}</b><br /><small>{fmt(e.at)} · {cam(e.cameraId).name}</small></span>
      {e.acknowledged ? <small>✓ {t("done")}</small> : actions && user.role !== "VIEWER" ? <button data-ack onClick={() => ack([e.id])}>{t("ack")}</button> : <small>● {t("open")}</small>}</li>)}</ul>;
  const ackAll = (list: typeof events) => user.role !== "VIEWER" && list.some((e) => !e.acknowledged) && <p><button data-ack-all onClick={() => ack(list.map((e) => e.id))}>{L("Tout marquer comme traité", "Mark all as done")}</button></p>;
  const bars = (items: [string, number][]) => { const max = Math.max(1, ...items.map((i) => i[1])); return <div className="bars">{items.map(([l, v]) => <div key={l}><span>{v}</span><i style={{ height: `${(v / max) * 90}px` }} /><small>{l}</small></div>)}</div>; };
  const online = cams.filter((c) => c.status === "ONLINE").length;

  const note = (text: string, customerId = user.customerId!) => (s: State): State => ({ ...s, log: [{ at: new Date().toISOString(), text, customerId }, ...s.log].slice(0, 30) });
  /** Adds a simulated event and shows a notification if the settings would send one. */
  const emit = (cameraId: string, type: EventType) => {
    const s = latest.current!; const c = s.data.cameras.find((x) => x.id === cameraId); if (!c) return;
    const e = makeEvent(cameraId, type, s.modes[cameraId] ?? "motion");
    setState((st) => ({ ...st, data: addEvent(st.data, e) }));
    if (alerts(type, e.at, s.siteModes[c.siteId] ?? "away", s.configs[cameraId] ?? DEFAULT_CONFIG, s.notify)) { setToast(e); timers.current.push(window.setTimeout(() => setToast((x) => x?.id === e.id ? null : x), 8000)); }
  };
  const emitRef = useRef(emit); emitRef.current = emit;
  const camsRef = useRef(cams); camsRef.current = cams;
  // Background activity: now and then one of the visible cameras "detects" something.
  useEffect(() => {
    if (!loaded || !state.session) return;
    let n = 0;
    const tick = () => {
      if (document.hidden) return;
      const s = latest.current!;
      const able = camsRef.current.filter((c) => canDetect(c, s.configs[c.id] ?? DEFAULT_CONFIG));
      if (able.length) { emitRef.current(able[Math.floor(Math.random() * able.length)]!.id, n++ % 3 === 1 ? "PERSON" : "MOTION"); }
    };
    let every = 0;
    const first = window.setTimeout(() => { tick(); every = window.setInterval(tick, 75_000); }, 30_000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [loaded, state.session]);

  if (!loaded) return <div className="dark" />;
  if (!state.session) return <div className="dark"><p className="notice">{t("notice")}</p><Register lang={lang} setLang={setLang} onSample={() => switchUser("u-c1")}
    onRegister={(n, o, s) => { const r = register(data, n, o, s); setState((st) => ({ ...st, data: r.data, session: r.userId, subs: { ...st.subs, [r.data.users.at(-1)!.customerId!]: 0 } })); go("install"); }} /></div>;

  const used = data.cameras.filter((c) => c.customerId === user.customerId).length;
  const full = !!user.customerId && atLimit(used, state.subs[user.customerId] ?? 0);
  const unread = events.filter((e) => !e.acknowledged).length;
  return <div className="dark">
    <p className="notice">{t("notice")}</p>
    {toast && cams.some((c) => c.id === toast.cameraId) && <div className="toast" role="status" data-toast><button onClick={() => openCam(toast.cameraId)}><img className="thumb" src={posterSrc(toast.cameraId)} alt="" /><span><b>{t(toast.type)}</b><br /><small>{cam(toast.cameraId).name} · {L("simulation", "simulated")}</small></span></button><button aria-label={L("Fermer", "Dismiss")} onClick={() => setToast(null)}>×</button></div>}
    <header className="bar"><a className="brand" href="/"><Brand /></a>
      <button className="avatar" aria-label={t("settings")} onClick={() => go("settings")}>{user.name.slice(0, 1).toUpperCase()}</button></header>
    <main>
      <h2>{page === "more" ? L("Plus", "More") : t(page)}</h2>
      {page === "more" && <div className="menu">{nav.filter((k) => !tabs.includes(k) && k !== "more").map((k) => <button key={k} data-nav={k} onClick={() => go(k)}><Icon name={k} />{t(k)}</button>)}</div>}
      {page === "dashboard" && <>
        <div className={`status-card${online < cams.length ? " warn" : ""}`}><span className="dot"><Icon name="operations" size={30} /></span><div><h3>{cams.length === 0 ? L("Aucune caméra", "No camera yet") : online < cams.length ? `${cams.length - online} ${t("offline").toLowerCase()}` : L("Toutes les caméras sont en ligne", "All cameras are online")}</h3><p>{data.customers.find((c) => c.id === user.customerId)?.name}</p></div></div>
        {cams.length === 0 && user.role === "CUSTOMER" && <p><button className="primary" onClick={() => go("install")}>{L("Installer une caméra", "Install a camera")}</button></p>}
        {cams.length > 0 && <div className="grid wide">{cams.slice(0, 2).map((c) => <button className="card tile" key={c.id} onClick={() => openCam(c.id)}><Feed cameraId={c.id} offline={c.status === "OFFLINE"} label={c.name} live config={config(c.id)} recording={recording(c.id)} /><span>{c.name}</span><small className={c.status}>{t(c.status === "ONLINE" ? "online" : "offline")}</small></button>)}</div>}
        <div className="grid">{([["total", cams.length], ["online", online], ["offline", cams.length - online], ["open", unread]] as [Key, number][]).map(([k, v]) => <div className="card stat" key={k}><small>{t(k)}</small><h3>{v}</h3></div>)}</div>
        <h3>{t("perDay")}</h3>{bars(days.slice(-7).map((x) => [`${x.slice(8)}/${x.slice(5, 7)}`, events.filter((e) => localDay(e.at) === x).length]))}
        <h3>{t("latest")}</h3>{eventList(events.slice(0, 5), false)}</>}
      {page === "install" && (full ? <div className="card" data-limit><h3>{L("Limite du forfait atteinte", "Plan limit reached")}</h3><p>{L("Votre forfait d'exemple est complet", "Your example plan is full")} ({used}). {L("Changez de forfait ou supprimez une caméra.", "Change plan or remove a camera.")}</p><button className="primary" onClick={() => go("subscription")}>{L("Voir les forfaits", "View plans")}</button></div>
        : <Wizard key={userId} lang={lang} sites={data.sites.filter((s) => s.customerId === user.customerId)} finish={(siteId, name, id) => { const next = addEvent(addCamera(data, user, siteId, name, id), makeEvent(id, "CAMERA_ONLINE", "motion")); setState((s) => note(`${L("Caméra ajoutée", "Camera added")}: ${name}`)({ ...s, data: next })); setSite(""); setQ(""); openCam(id); }} />)}
      {page === "operations" && <Operations lang={lang} sites={data.sites.filter((s) => s.customerId === user.customerId)} cameras={cams} modes={state.siteModes} log={state.log.filter((e) => e.customerId === user.customerId)}
        restarting={restarting} checks={state.checks} check={(k, on) => setState((s) => ({ ...s, checks: { ...s.checks, [k]: on ? new Date().toISOString() : "" } }))}
        setMode={(site, m) => setState((s) => note(`${site.name}: ${L(...MODE_NAMES[m])}`)({ ...s, siteModes: { ...s.siteModes, [site.id]: m } }))}
        disconnect={(c) => { setState((s) => note(`${L("Panne simulée", "Simulated outage")}: ${c.name}`)({ ...s, data: setStatus(s.data, c.id, "OFFLINE") })); emit(c.id, "CAMERA_OFFLINE"); }}
        restart={(c) => { setRestarting((r) => [...r, c.id]); timers.current.push(window.setTimeout(() => { setRestarting((r) => r.filter((x) => x !== c.id)); setState((s) => note(`${L("Redémarrée (simulation)", "Restarted (simulation)")}: ${c.name}`)({ ...s, data: setStatus(s.data, c.id, "ONLINE") })); emitRef.current(c.id, "CAMERA_ONLINE"); }, 4000)); }} />}
      {page === "cameras" && (openId && cams.some((c) => c.id === openId)
        ? <Detail key={openId + userId} history={eventList(events.filter((e) => e.cameraId === openId).slice(0, 15), true)} lang={lang} camera={cam(openId)} publicIp={toPublicCamera(user, cam(openId)).ip} site={siteName(cam(openId).siteId)} t={t} mode={recMode(openId)} config={config(openId)}
            testEvent={() => emit(openId, "PERSON")} recordNow={() => setState((s) => ({ ...s, data: addEvent(s.data, { ...makeEvent(openId, "RECORDING_STARTED", "motion"), acknowledged: true }) }))}
            remove={() => { if (!confirm(L("Supprimer cette caméra et ses événements ? (démo)", "Remove this camera and its events? (demo)"))) return; const name = cam(openId).name; const next = removeCamera(data, user, openId); setOpenId(null); setToast(null); setState((s) => note(`${L("Caméra supprimée", "Camera removed")}: ${name}`)({ ...s, data: next })); }}
            canEdit={canAccessCamera(user, cam(openId), "configure")} back={() => setOpenId(null)} others={cams} open={setOpenId}
            setMode={(m) => setState((s) => ({ ...s, modes: { ...s.modes, [openId]: m } }))}
            rename={(name) => setState((s) => ({ ...s, data: { ...s.data, cameras: s.data.cameras.map((c) => c.id === openId ? { ...c, name } : c) } }))}>{canAccessCamera(user, cam(openId), "configure") && <CameraSettings lang={lang} value={config(openId)} change={(v) => setState((s) => ({ ...s, configs: { ...s.configs, [openId]: v } }))} />}{user.role === "CUSTOMER" && <section className="card"><b>{L("Partager cette caméra", "Share this camera")}</b>
              {data.users.filter((u) => u.role === "VIEWER" && u.customerId === user.customerId).map((u) => <label className="check" key={u.id}><input type="checkbox" data-share={u.name} checked={!!u.cameraIds?.includes(openId)} onChange={(e) => setState((s) => note(`${u.name}: ${e.target.checked ? "+" : "−"} ${cam(openId).name}`)({ ...s, data: shareCamera(s.data, user, u.id, openId, e.target.checked) }))} /> {u.name} <small>{u.recordings ? t("recordings") : L("direct seul", "live only")}</small></label>)}
              <div className="row"><button onClick={() => go("users")}>{L("Inviter quelqu'un", "Invite someone")}</button></div></section>}</Detail>
        : <>
          <div className="row filters">{select(site, setSite, "sites", sites.map((s) => [s.id, s.name]))}<input placeholder={t("search")} aria-label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Wall key={site + q + userId} lang={lang} layout={state.layout} setLayout={(layout) => setState((st) => ({ ...st, layout }))} open={setOpenId}
            cameras={filtered.map((c) => ({ id: c.id, feed: c.id, name: c.name, offline: c.status === "OFFLINE", status: t(c.status === "ONLINE" ? "online" : "offline"), config: config(c.id), recording: recording(c.id) }))} />
          {filtered.length === 0 && <p>{t("none")}</p>}
          {user.role !== "VIEWER" && <p><button className="primary" data-add-camera onClick={() => go("install")}>{L("Ajouter une caméra", "Add camera")}</button></p>}</>)}
      {page === "sites" && <><ul className="list">{sites.map((s) => <li key={s.id}><span><b>{s.name}</b><br /><small>{cams.filter((c) => c.siteId === s.id).length} {t("cameras")}</small></span><span className="row"><button onClick={() => { go("cameras"); setSite(s.id); }}>{t("cameras")}</button>{canManageSites(user, s.customerId) && !data.cameras.some((c) => c.siteId === s.id) && <button data-del-site={s.name} onClick={() => { if (confirm(L("Supprimer ce site ?", "Remove this site?"))) setState((st) => ({ ...st, data: removeSite(st.data, user, s.id) })); }}>{t("del")}</button>}</span></li>)}</ul>
        {data.customers.some((c) => canManageSites(user, c.id)) && <form className="row" onSubmit={submit((n, x) => addSite(data, user, x, n))}><b>{t("addSite")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
          <select name="target">{data.customers.filter((c) => canManageSites(user, c.id)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button>{t("add")}</button></form>}</>}
      {page === "events" && <>{select(type, setType, "events", [...new Set(events.map((e) => e.type))].map((x) => [x, t(x)]))}{ackAll(events.filter((e) => !type || e.type === type))}{eventList(events.filter((e) => !type || e.type === type), true)}</>}
      {page === "recordings" && <>
        <div className="row">{select(day, setDay, "date", days.map((x) => [x, x]))}{select(recCam, setRecCam, "cameras", cams.map((c) => [c.id, c.name]))}{select(type, setType, "events", ["MOTION", "PERSON", "RECORDING_STARTED"].map((x) => [x, t(x as Key)]))}</div>
        <p><small>{L("Chronologie 24 h (heure du Cameroun)", "24 h timeline (Cameroon time)")} · {day || (recs[0] ? localDay(recs[0].at) : "—")}</small></p>
        <div className="timeline">{recs.filter((e) => localDay(e.at) === (day || (recs[0] && localDay(recs[0].at)))).map((e) => <button key={e.id} aria-label={fmt(e.at)} title={fmt(e.at)} style={{ left: `${Math.min(97, localHour(e.at) / 24 * 100)}%` }} onClick={() => setPlaying(e.id)} />)}</div>
        <div className="row between"><small>00h</small><small>12h</small><small>24h</small></div>
        <p><small>{L("Stockage (exemple)", "Storage (example)")}: {(recs.length * 0.4).toFixed(1)} / 50 GB</small></p><meter min={0} max={50} value={recs.length * 0.4} />
        <ul className="list">{recs.length === 0 && <li>{t("none")}</li>}{recs.slice(0, 60).map((e) => <li key={e.id} className="rec"><img className="thumb" src={posterSrc(e.cameraId)} alt="" /><span><b>{cam(e.cameraId).name}</b><br /><small>{fmt(e.at)} · {t(e.type)} · DEMO</small></span>
          <span className="row"><button onClick={() => setPlaying(playing === e.id ? null : e.id)}>{t(playing === e.id ? "pause" : "play")}</button><button onClick={() => { if (confirm(L("Supprimer cet enregistrement ? (démo)", "Delete this recording? (demo)"))) setState((s) => ({ ...s, deleted: [...s.deleted, e.id] })); }}>{t("del")}</button></span>
          {playing === e.id && <><Feed cameraId={e.cameraId} controls label={`${t("rec")} ${fmt(e.at)}`} /><a className="dl" download={`DEMO-${e.id}.mp4`} href={videoSrc(e.cameraId)}>{t("download")}</a></>}</li>)}</ul></>}
      {page === "users" && <><ul className="list">{data.users.filter((u) => u.customerId === user.customerId).map((u) => <li key={u.id}><span><b>{u.name}</b><br /><small>{u.role === "VIEWER" ? `${visibleCameras(u, data).length} ${t("cameras")} · ${u.recordings ? t("recordings") : L("direct seul", "live only")}` : L("Propriétaire", "Owner")}</small></span>
        {u.role === "VIEWER" && <span className="row"><button data-as onClick={() => { switchUser(u.id); go("dashboard"); }}>{L("Voir comme", "View as")}</button><button onClick={() => { if (confirm(L("Retirer cet invité ?", "Remove this guest?"))) setState((s) => ({ ...s, data: removeUser(s.data, user, u.id) })); }}>{t("del")}</button></span>}</li>)}</ul>
        <form className="stack card" onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; const v = new FormData(f); try { const next = inviteUser(data, user, String(v.get("name")), v.getAll("cam").map(String), v.get("rec") === "on"); setState((s) => note(`+ ${v.get("name")}`)({ ...s, data: next })); f.reset(); } catch (e) { alert((e as Error).message); } }}>
          <b>{L("Inviter et partager des caméras (simulé, aucun e-mail). Les invités ne peuvent rien modifier.", "Invite and share cameras (simulated, no e-mail). Guests cannot change anything.")}</b><input name="name" required maxLength={60} placeholder={t("name")} />
          {cams.map((c) => <label className="check" key={c.id}><input type="checkbox" name="cam" value={c.id} /> {c.name}</label>)}
          <label className="check"><input type="checkbox" name="rec" /> {t("recordings")}</label><button>{t("add")}</button></form></>}
      {page === "notifications" && (state.notify ? <>{ackAll(events)}{eventList(events.filter((e) => !e.acknowledged), true)}</> : <p>{t("notifyOff")}</p>)}
      {page === "subscription" && user.customerId && <><div className="grid">{EXAMPLE_PLANS.map((p, i) => { const current = state.subs[user.customerId!] === i; const tooSmall = p.max > 0 && used > p.max;
        return <div className="card" key={p.name} data-plan={p.name}><h3>{p.name}</h3><p><small>{p.max ? `${t("upTo")} ${p.max} ${t("cameras").toLowerCase()}` : t("custom")}</small></p><p>{state.prices[i] ? `${state.prices[i]!.toLocaleString(lang === "en" ? "en-GB" : "fr-FR")} FCFA` : t("custom")}</p><button aria-pressed={current} disabled={tooSmall} onClick={() => setState((s) => ({ ...s, subs: { ...s.subs, [user.customerId!]: i } }))}>{t(current ? "current" : tooSmall ? "tooSmall" : "choose")}</button></div>; })}</div><p><small>{used} {t("cameras").toLowerCase()} · {t("noPayment")}</small></p></>}
      {page === "settings" && <><div className="card"><b>{user.name}</b><br /><small>{data.customers.find((c) => c.id === user.customerId)?.name} · {user.role === "VIEWER" ? L("Invité", "Invited") : L("Propriétaire", "Owner")}</small>
        <div className="row"><button data-logout onClick={() => switchUser(null)}>{L("Se déconnecter", "Log out")}</button><button data-reset onClick={() => { if (confirm(L("Effacer toutes vos modifications de la démo ?", "Erase all your demo changes?"))) { setToast(null); setState(fresh()); go("dashboard"); } }}>{t("reset")}</button></div></div>{user.role === "VIEWER" && <p><button onClick={() => { switchUser(data.users.find((u) => u.customerId === user.customerId && u.role === "CUSTOMER")!.id); go("users"); }}>{L("Revenir au propriétaire (démo)", "Back to owner (demo)")}</button></p>}<label className="check"><input type="checkbox" checked={state.notify} onChange={(e) => setState((s) => ({ ...s, notify: e.target.checked }))} /> {t("notifications")}</label><div className="row"><LangSwitch lang={lang} setLang={setLang} /></div></>}
      {page === "support" && <><p><small>{t("noSend")}</small></p><ul className="list">{visibleTickets(user, state.tickets).length === 0 && <li>{t("none")}</li>}{visibleTickets(user, state.tickets).map((x) => <li key={x.id}><span><b>{x.text}</b><br /><small>{data.customers.find((c) => c.id === x.customerId)?.name}</small></span>{x.closed ? <small>✓ {t("done")}</small> : <button onClick={() => setState((s) => ({ ...s, tickets: s.tickets.map((y) => y.id === x.id ? { ...y, closed: true } : y) }))}>{t("ack")}</button>}</li>)}</ul>
        {user.role === "CUSTOMER" && <form className="row" onSubmit={(ev) => { ev.preventDefault(); const f = ev.currentTarget; try { const n = createTicket(user, String(new FormData(f).get("text"))); setState((s) => ({ ...s, tickets: [...s.tickets, n] })); f.reset(); } catch (e) { alert((e as Error).message); } }}><input name="text" required maxLength={500} placeholder={t("support")} /><button>{t("add")}</button></form>}</>}
      <p className="credit">{t("credit")} <a href="https://github.com/intel-iot-devkit/sample-videos">Intel IoT DevKit</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
    </main>
    <nav className="tabs">{tabs.map((k) => <button key={k} data-nav={k} aria-current={k === page || (k === "more" && !tabs.includes(page)) ? "page" : undefined} onClick={() => go(k)}><Icon name={k} /><span>{k === "more" ? L("Plus", "More") : k === "dashboard" ? L("Accueil", "Home") : k === "recordings" ? L("Vidéos", "Videos") : t(k)}</span>
      {k === "events" && unread > 0 && <i className="count">{unread > 99 ? "99+" : unread}</i>}</button>)}</nav>
  </div>;
}

function Detail({ lang, camera: c, publicIp, site, t, mode, setMode, config, canEdit, rename, remove, testEvent, recordNow, back, others, open, history, children }: { lang: Lang; camera: Camera; publicIp?: string; site: string; t: (k: Key) => string; mode: Mode; setMode: (m: Mode) => void; config: CamConfig; canEdit: boolean; rename: (n: string) => void; remove: () => void; testEvent: () => void; recordNow: () => void; back: () => void; others: Camera[]; open: (id: string) => void; history: React.ReactNode; children: React.ReactNode }) {
  const L = useLang().trFor(lang);
  const [view, setView] = useState({ pan: 0, tilt: 0, zoom: 1 });
  const [on, setOn] = useState({ sound: false, talk: false, siren: false, light: false });
  const [name, setName] = useState(c.name);
  const [hint, setHint] = useState("");
  const [connecting, setConnecting] = useState(c.status === "ONLINE");
  useEffect(() => { const id = setTimeout(() => setConnecting(false), 900); return () => clearTimeout(id); }, []);
  useEffect(() => { if (!on.siren) return; const id = setTimeout(() => setOn((o) => ({ ...o, siren: false })), 10000); return () => clearTimeout(id); }, [on.siren]);
  useEffect(() => { if (!hint) return; const id = setTimeout(() => setHint(""), 4000); return () => clearTimeout(id); }, [hint]);
  const box = useRef<HTMLDivElement>(null);
  const off = c.status === "OFFLINE";
  const blind = off || config.privacy;
  const move = (pan: number, tilt: number, z = 0) => setView((v) => {
    // Panning needs some zoom margin, otherwise the sample image would show empty edges.
    const zoom = z ? Math.min(3, Math.max(1, v.zoom + z)) : Math.max(v.zoom, 1.5);
    const limit = ((zoom - 1) / zoom) * 50; const clamp = (x: number) => Math.max(-limit, Math.min(limit, x));
    return { zoom, pan: clamp(v.pan + pan / 3), tilt: clamp(v.tilt + tilt / 3) };
  });
  const snapshot = () => {
    const v = box.current!.querySelector("video"); if (!v) return;
    const cv = document.createElement("canvas"); cv.width = v.videoWidth || 640; cv.height = v.videoHeight || 360;
    const g = cv.getContext("2d")!; g.drawImage(v, 0, 0, cv.width, cv.height); g.fillStyle = "#fff"; g.font = "bold 22px monospace"; g.fillText(`DEMO ${new Date().toISOString().slice(0, 19)}Z`, 12, 30);
    const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = `DEMO-${c.id}.png`; a.click(); setHint(L("Capture enregistrée", "Snapshot saved")); };
  const toggle = (key: keyof typeof on, label: string, disabled = off) => <button data-ctl={key} aria-pressed={on[key]} disabled={disabled} onClick={() => setOn((o) => ({ ...o, [key]: !o[key] }))}>{label}</button>;
  const status = on.siren ? L("Sirène active (simulée, 10 s)", "Siren on (simulated, 10 s)") : on.talk ? L("Vous parlez (simulé, micro non utilisé)", "Talking (simulated, microphone not used)") : on.sound ? L("Son activé (les vidéos d'exemple sont muettes)", "Sound on (sample videos are silent)") : on.light ? L("Projecteur allumé (simulé)", "Spotlight on (simulated)") : hint;
  return <>
    <div className="row"><button onClick={back}>← {t("back")}</button><select aria-label={t("cameras")} value={c.id} onChange={(e) => open(e.target.value)}>{others.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
    <div ref={box} className={`player${on.siren ? " siren" : ""}`}><Feed cameraId={c.id} offline={off} label={c.name} {...view} live config={config} recording={mode === "continuous"} sound={on.sound} light={on.light} />{connecting && !off && <span className="connecting">{L("Connexion…", "Connecting…")}</span>}</div>
    <p className="state" role="status">{status}</p>
    <div className="controls">{toggle("sound", L("Son", "Sound"))}{canEdit && toggle("talk", L("Parler", "Talk"))}{canEdit && toggle("siren", L("Sirène", "Siren"))}{canEdit && toggle("light", L("Lumière", "Light"), blind)}
      <button disabled={blind} onClick={snapshot}>{t("snapshot")}</button>
      {canEdit && <button data-record disabled={blind} onClick={() => { recordNow(); setHint(L("Clip ajouté aux vidéos (simulé)", "Clip added to videos (simulated)")); }}>{L("Enregistrer", "Record clip")}</button>}
      <button onClick={() => { const el = box.current!; if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); else (el.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.(); }}>{t("full")}</button>
      {canEdit && <button data-test-event disabled={blind || config.sensitivity === 0} onClick={testEvent}>{L("Tester une alerte", "Test alert")}</button>}</div>
    {canEdit && <div className="row ptz"><b>{t("ptz")}</b>{([["←", -30, 0, 0, "left"], ["→", 30, 0, 0, "right"], ["↑", 0, -20, 0, "up"], ["↓", 0, 20, 0, "down"], ["+", 0, 0, 0.25, "zoom in"], ["−", 0, 0, -0.25, "zoom out"]] as const).map(([l, x, y, z, n]) => <button key={l} aria-label={n} disabled={blind} onClick={() => move(x, y, z)}>{l}</button>)}</div>}
    {canEdit && <div className="row"><label>{t("name")} <input data-rename value={name} maxLength={60} onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) rename(e.target.value); }} onBlur={() => setName(name.trim() || c.name)} /></label>
      <label>{t("rec")} <select data-recmode value={mode} onChange={(e) => setMode(e.target.value as Mode)}>{(["off", "continuous", "motion"] as const).map((m) => <option key={m} value={m}>{t(m)}</option>)}</select></label></div>}
    <p><small>{site} · {c.manufacturer} {c.model} · {c.serial} · {c.resolution} · {c.protocol}{publicIp ? ` · IP ${publicIp}` : ""} · {t("rec")}: {t(mode)}</small></p>
    {children}<h3>{t("events")}</h3>{history}
    {canEdit && <p><button className="danger" data-remove onClick={remove}>{L("Supprimer la caméra", "Remove camera")}</button></p>}
  </>;
}
