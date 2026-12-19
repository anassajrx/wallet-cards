import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Carte fidélité",
  description: "Cartes de fidélité digitales",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Fidélité" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f3ee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
