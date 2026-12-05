import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "CM REC", description: "CM REC video surveillance – demo" };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
