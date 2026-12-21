import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, Newsreader } from "next/font/google";
import { LangProvider } from "@/components/LangProvider";
import { getT } from "@/lib/lang";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", preload: false });
const serif = Newsreader({ subsets: ["latin"], style: "italic", weight: "500", variable: "--font-serif", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("Carte fidélité"),
    description: t("Cartes de fidélité digitales"),
    icons: { icon: "/icon/192", apple: { url: "/icon/180", sizes: "180x180" } },
    appleWebApp: { capable: true, statusBarStyle: "default", title: t("Fidélité") },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

// Chrome may offer its install prompt before React is ready: keep it for components/InstallGuide.tsx.
const KEEP_INSTALL_PROMPT =
  "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bip=e;dispatchEvent(new Event('bip'))})";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getT();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${inter.variable} ${arabic.variable} ${serif.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: KEEP_INSTALL_PROMPT }} />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
