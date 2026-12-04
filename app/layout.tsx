import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "NDASI Security", description: "Vidéosurveillance NDASI – démonstration" };
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="fr"><body>{children}</body></html>;
}
