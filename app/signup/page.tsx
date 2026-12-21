import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { SignupForm } from "./SignupForm";

export default async function SignupPage() {
  const { t } = await getT();
  return (
    <main>
      <TopBar title={t("Inscription")} back="/" />
      <h1>{t("Créez la carte de votre commerce")}</h1>
      <p className="muted">{t("Vos clients reçoivent une carte sur leur téléphone, sans application à télécharger.")}</p>
      <SignupForm />
      <p className="muted">{t("Déjà un compte ?")} <Link href="/staff/login">{t("Se connecter")}</Link></p>
    </main>
  );
}
