import type { User } from "./types";
export interface Ticket { id: string; customerId: string; text: string; closed: boolean }
const staff = (u: User) => u.role === "SUPER_ADMIN" || u.role === "ADMIN";
export const visibleTickets = (u: User, all: Ticket[]) => all.filter((x) => staff(u) || (u.role === "CUSTOMER" && x.customerId === u.customerId));
export function createTicket(u: User, text: string): Ticket {
  const t = text.trim();
  if (u.role !== "CUSTOMER" || !u.customerId) throw new Error("FORBIDDEN");
  if (!t || t.length > 500) throw new Error("INVALID_TEXT");
  return { id: `t${Date.now()}`, customerId: u.customerId, text: t, closed: false };
}
