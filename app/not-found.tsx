import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main>
      <TopBar title={t("Carte fidélité")} />
      <h1>{t("Page introuvable")}</h1>
      <p className="muted">{t("Le lien est peut-être incomplet. Scannez à nouveau le QR code.")}</p>
      <Link className="btn" href="/">{t("Accueil")}</Link>
    </main>
  );
}
