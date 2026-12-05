import type { DemoData, User } from "./types";
export const MODES = ["home", "away", "night", "off"] as const;
export type SiteMode = (typeof MODES)[number];
function clean(v: string) { const n = v.trim(); if (!n || n.length > 60) throw new Error("INVALID_NAME"); return n; }
/** Demo registration: creates an isolated account. No password, nothing is sent to a server. */
export function register(d: DemoData, name: string, organisation: string, siteName: string, id = Date.now()): { data: DemoData; userId: string } {
  const customer = { id: `c${id}`, name: clean(organisation) };
  const user: User = { id: `u${id}`, name: clean(name), role: "CUSTOMER", customerId: customer.id };
  const site = { id: `s${id}`, customerId: customer.id, name: clean(siteName) };
  return { userId: user.id, data: { ...d, customers: [...d.customers, customer], users: [...d.users, user], sites: [...d.sites, site] } };
}
export function inviteUser(d: DemoData, owner: User, name: string, cameraIds: string[], recordings: boolean, id = Date.now()): DemoData {
  if (owner.role !== "CUSTOMER" || !owner.customerId) throw new Error("FORBIDDEN");
  if (cameraIds.some((c) => d.cameras.find((x) => x.id === c)?.customerId !== owner.customerId)) throw new Error("FORBIDDEN");
  return { ...d, users: [...d.users, { id: `u${id}`, name: clean(name), role: "VIEWER", customerId: owner.customerId, cameraIds, recordings }] };
}
export function removeUser(d: DemoData, owner: User, userId: string): DemoData {
  const target = d.users.find((u) => u.id === userId);
  if (owner.role !== "CUSTOMER" || target?.role !== "VIEWER" || target.customerId !== owner.customerId) throw new Error("FORBIDDEN");
  return { ...d, users: d.users.filter((u) => u.id !== userId) };
}
export function shareCamera(d: DemoData, owner: User, userId: string, cameraId: string, shared: boolean): DemoData {
  const target = d.users.find((u) => u.id === userId);
  const camera = d.cameras.find((c) => c.id === cameraId);
  if (owner.role !== "CUSTOMER" || target?.role !== "VIEWER" || target.customerId !== owner.customerId || camera?.customerId !== owner.customerId) throw new Error("FORBIDDEN");
  const others = (target.cameraIds ?? []).filter((c) => c !== cameraId);
  return { ...d, users: d.users.map((u) => u.id === userId ? { ...u, cameraIds: shared ? [...others, cameraId] : others } : u) };
}
