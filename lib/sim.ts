import type { CamConfig } from "./config";
import type { SiteMode } from "./ops";
import type { Camera, CameraEvent, DemoData, EventType } from "./types";

/** Browser-side simulation of camera behaviour. Nothing here talks to a real device. */
export type RecMode = "off" | "continuous" | "motion";
/** Cameroon is UTC+1 all year. */
export const localDay = (iso: string) => new Date(Date.parse(iso) + 3600_000).toISOString().slice(0, 10);
export const localHour = (iso: string) => { const d = new Date(Date.parse(iso) + 3600_000); return d.getUTCHours() + d.getUTCMinutes() / 60; };
export const isNight = (iso: string) => { const h = localHour(iso); return h >= 18 || h < 6; };

/** Would this detection push a notification? Mirrors site mode and per-camera settings. */
export function alerts(type: EventType, at: string, mode: SiteMode, cfg: CamConfig, enabled: boolean): boolean {
  if (!enabled) return false;
  if (type === "CAMERA_OFFLINE") return cfg.notify !== "never";
  if (mode === "off" || cfg.notify === "never" || (cfg.notify === "night" && !isNight(at))) return false;
  if (mode === "home") return type === "PERSON";
  if (mode === "night") return isNight(at);
  return true;
}
/** A camera detects nothing while offline, masked, or with sensitivity at zero. */
export const canDetect = (camera: Camera, cfg: CamConfig) => camera.status === "ONLINE" && !cfg.privacy && cfg.sensitivity > 0;

export function makeEvent(cameraId: string, type: EventType, rec: RecMode, now = Date.now()): CameraEvent {
  const detection = type === "MOTION" || type === "PERSON";
  return { id: `sim${now}-${cameraId}-${type}`, cameraId, type, at: new Date(now).toISOString(), acknowledged: false, recorded: detection ? rec !== "off" : undefined };
}
export const addEvent = (d: DemoData, e: CameraEvent): DemoData => ({ ...d, events: [e, ...d.events].slice(0, 150) });
export const setStatus = (d: DemoData, cameraId: string, status: Camera["status"]): DemoData => ({ ...d, cameras: d.cameras.map((c) => c.id === cameraId ? { ...c, status } : c) });
/** Id for a new demo camera, chosen so the sample footage fits the name (entrance, indoor, parking). */
export function newCameraId(name: string, now = Date.now()): string {
  const spot = /park/i.test(name) ? 2 : /counter|caisse|warehouse|entrep|shop|office|bureau/i.test(name) ? 1 : 0;
  return `cam${now * 3 + 1 + spot}`;
}
