import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; confirmed?: string }> }) {
  const { t } = await getT();
  const { next, confirmed } = await searchParams;
  return (
    <main>
      <TopBar title={t("Espace commerçant")} back="/" />
      <h1>{t("Bon retour")}</h1>
      <p className="muted">{t("Connectez-vous pour ajouter des tampons ou des points.")}</p>
      {confirmed && <p className="ok">{t("Email confirmé. Connectez-vous pour continuer.")}</p>}
      <LoginForm next={next || "/staff"} />
      <p className="muted">{t("Pas encore de compte ?")} <Link href="/signup">{t("Créer mon commerce")}</Link></p>
    </main>
  );
}
