"use client";
import { useRef, useState } from "react";
import Feed from "./Feed";
import { useLang, type Lang } from "./i18n";
import { LAYOUTS, paginate, type Layout } from "../lib/wall";

export interface WallCam { id: string; feed: string; name: string; offline?: boolean; status?: string }
const CELLS: Record<Layout, number> = { list: 0, "1": 1, "4": 4, "6": 6, "9": 9 };

function LayoutIcon({ layout }: { layout: Layout }) {
  const boxes: Record<Layout, number[][]> = {
    list: [[2, 3, 20, 7], [2, 14, 20, 7]], "1": [[2, 4, 20, 16]],
    "4": [0, 1, 2, 3].map((i) => [2 + (i % 2) * 11, 3 + Math.floor(i / 2) * 10, 9, 8]),
    "6": [[2, 3, 13, 12], [17, 3, 5, 5], [17, 10, 5, 5], [2, 17, 5, 5], [9, 17, 6, 5], [17, 17, 5, 5]],
    "9": Array.from({ length: 9 }, (_, i) => [2 + (i % 3) * 7, 3 + Math.floor(i / 3) * 6.5, 5, 5]),
  };
  return <svg width={24} height={24} viewBox="0 0 24 24" fill="currentColor" aria-hidden>{boxes[layout].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={1} />)}</svg>;
}

/** Camera wall with selectable layouts, paging by buttons or swipe, and a large (rotatable) mode. */
export default function Wall({ lang, cameras, layout, setLayout, open }: { lang: Lang; cameras: WallCam[]; layout: Layout; setLayout: (l: Layout) => void; open?: (id: string) => void }) {
  const L = useLang().trFor(lang);
  const [page, setPage] = useState(0); const [selected, setSelected] = useState(""); const [large, setLarge] = useState(false); const [turned, setTurned] = useState(false);
  const touch = useRef(0);
  const view = paginate(cameras, layout, page);
  const picked = view.items.find((c) => c.id === selected) ?? view.items[0];
  const names: Record<Layout, string> = { list: L("Liste", "Liste", "List"), "1": L("Vue unique", "Einzelansicht", "Single view"), "4": L("Quatre caméras", "Quad-Ansicht", "Quad view"), "6": L("1 grande + 5", "1 groß + 5", "1 large + 5"), "9": L("Neuf caméras", "9er-Ansicht", "Nine cameras") };
  const choose = (l: Layout) => { const first = cameras.findIndex((c) => c.id === picked?.id); setLayout(l); setPage(l === "list" || first < 0 ? 0 : Math.floor(first / Number(l))); };
  const tap = (id: string) => {
    if (layout === "list") return open?.(id);
    if (picked?.id === id && selected && layout !== "1") { setSelected(id); setLayout("1"); setPage(cameras.findIndex((c) => c.id === id)); } else setSelected(id);
  };
  return <div className={`wall${large ? " large" : ""}${large && turned ? " turned" : ""}`}>
    <div className="layouts" role="group" aria-label={L("Disposition", "Ansicht", "Layout")}>{LAYOUTS.map((l) => <button key={l} data-layout={l} aria-label={names[l]} title={names[l]} aria-pressed={layout === l} onClick={() => choose(l)}><LayoutIcon layout={l} /></button>)}</div>
    <div className={`cells l${layout}`} onTouchStart={(e) => { touch.current = e.touches[0]!.clientX; }} onTouchEnd={(e) => { const dx = e.changedTouches[0]!.clientX - touch.current; if (layout !== "list" && Math.abs(dx) > 60) setPage(view.page + (dx < 0 ? 1 : -1)); }}>
      {view.items.map((c) => <button key={c.id} data-cam={c.id} data-camera={c.name} className={layout === "list" ? "card tile" : "cell"} aria-pressed={layout === "list" ? undefined : picked?.id === c.id} onClick={() => tap(c.id)}>
        <Feed cameraId={c.feed} offline={c.offline} label={c.name} />{layout === "list" && <><span>{c.name}</span>{c.status && <small className={c.offline ? "OFFLINE" : "ONLINE"}>{c.status}</small>}</>}</button>)}
      {Array.from({ length: Math.max(0, CELLS[layout] - view.items.length) }, (_, i) => <div key={i} className="cell empty">+</div>)}
    </div>
    {layout !== "list" && cameras.length > 0 && <>
      <div className="row between"><button data-prev aria-label={L("Page précédente", "Vorherige Seite", "Previous page")} disabled={view.page === 0} onClick={() => setPage(view.page - 1)}>‹</button><b data-page>{view.page + 1} / {view.pages}</b><button data-next-page aria-label={L("Page suivante", "Nächste Seite", "Next page")} disabled={view.page >= view.pages - 1} onClick={() => setPage(view.page + 1)}>›</button></div>
      <div className="row between"><span data-picked>{picked?.name}</span><span className="row">{open && picked && <button className="primary" data-open onClick={() => open(picked.id)}>{L("Ouvrir", "Öffnen", "Open")}</button>}
        <button data-large onClick={() => { setLarge(!large); setTurned(false); }}>{large ? L("Fermer", "Schließen", "Close") : L("Agrandir", "Vergrößern", "Enlarge")}</button>
        {large && <button data-turn aria-pressed={turned} onClick={() => setTurned(!turned)}>{L("Paysage", "Querformat", "Landscape")}</button>}</span></div></>}
  </div>;
}
