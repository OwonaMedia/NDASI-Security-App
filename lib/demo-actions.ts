import type { Camera, DemoData, User } from "./types";
import { canAccessCamera } from "./authz";
const staff = (u: User) => u.role === "SUPER_ADMIN" || u.role === "ADMIN";
export const canManageSites = (u: User, customerId: string) => staff(u) || (u.role === "CUSTOMER" && u.customerId === customerId);
function clean(name: string) { const n = name.trim(); if (!n || n.length > 60) throw new Error("INVALID_NAME"); return n; }
export function addSite(d: DemoData, u: User, customerId: string, name: string): DemoData {
  if (!canManageSites(u, customerId) || !d.customers.some((c) => c.id === customerId)) throw new Error("FORBIDDEN");
  return { ...d, sites: [...d.sites, { id: `s${Date.now()}`, customerId, name: clean(name) }] };
}
export function addCamera(d: DemoData, u: User, siteId: string, name: string, id = `cam${Date.now()}`): DemoData {
  const site = d.sites.find((s) => s.id === siteId);
  const allowed = site && (canManageSites(u, site.customerId) || (u.role === "INSTALLER" && u.siteIds?.includes(siteId)));
  if (!site || !allowed) throw new Error("FORBIDDEN");
  const n = id.replace(/\D/g, "");
  const cam: Camera = { id, customerId: site.customerId, siteId, name: clean(name), manufacturer: "Generic", model: "Demo", serial: `DEMO-${n}`, ip: "192.0.2.200", resolution: "1920x1080", protocol: "ONVIF", status: "ONLINE" };
  return { ...d, cameras: [...d.cameras, cam] };
}
export function removeCamera(d: DemoData, u: User, cameraId: string): DemoData {
  const camera = d.cameras.find((c) => c.id === cameraId);
  if (!camera || !canAccessCamera(u, camera, "configure")) throw new Error("FORBIDDEN");
  return { ...d, cameras: d.cameras.filter((c) => c.id !== cameraId), events: d.events.filter((e) => e.cameraId !== cameraId),
    users: d.users.map((x) => x.cameraIds ? { ...x, cameraIds: x.cameraIds.filter((c) => c !== cameraId) } : x) };
}
/** Only empty sites can be removed, so no camera is ever orphaned. */
export function removeSite(d: DemoData, u: User, siteId: string): DemoData {
  const site = d.sites.find((s) => s.id === siteId);
  if (!site || !canManageSites(u, site.customerId)) throw new Error("FORBIDDEN");
  if (d.cameras.some((c) => c.siteId === siteId)) throw new Error("SITE_NOT_EMPTY");
  return { ...d, sites: d.sites.filter((s) => s.id !== siteId) };
}
