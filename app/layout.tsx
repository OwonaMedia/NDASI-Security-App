import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "NDASI Security", description: "NDASI video surveillance – demo" };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
