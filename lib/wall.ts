export const LAYOUTS = ["list", "1", "4", "6", "9"] as const;
export type Layout = (typeof LAYOUTS)[number];
export const perPage = (l: Layout, total: number) => (l === "list" ? Math.max(1, total) : Number(l));
export function paginate<T>(items: T[], layout: Layout, page: number) {
  const size = perPage(layout, items.length);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(0, page), pages - 1);
  return { pages, page: current, items: items.slice(current * size, current * size + size) };
}
