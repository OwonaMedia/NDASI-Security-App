import type { Camera, DemoData, User } from "./types";
const staff = (u: User) => u.role === "SUPER_ADMIN" || u.role === "ADMIN";
export const canManageSites = (u: User, customerId: string) => staff(u) || (u.role === "CUSTOMER" && u.customerId === customerId);
function clean(name: string) { const n = name.trim(); if (!n || n.length > 60) throw new Error("INVALID_NAME"); return n; }
export function addSite(d: DemoData, u: User, customerId: string, name: string): DemoData {
  if (!canManageSites(u, customerId) || !d.customers.some((c) => c.id === customerId)) throw new Error("FORBIDDEN");
  return { ...d, sites: [...d.sites, { id: `s${Date.now()}`, customerId, name: clean(name) }] };
}
export function addCamera(d: DemoData, u: User, siteId: string, name: string): DemoData {
  const site = d.sites.find((s) => s.id === siteId);
  const allowed = site && (canManageSites(u, site.customerId) || (u.role === "INSTALLER" && u.siteIds?.includes(siteId)));
  if (!site || !allowed) throw new Error("FORBIDDEN");
  const n = Date.now();
  const cam: Camera = { id: `cam${n}`, customerId: site.customerId, siteId, name: clean(name), manufacturer: "Generic", model: "Demo", serial: `DEMO-${n}`, ip: "192.0.2.200", resolution: "1920x1080", protocol: "ONVIF", status: "ONLINE" };
  return { ...d, cameras: [...d.cameras, cam] };
}
