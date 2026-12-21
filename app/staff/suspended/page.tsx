import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { logout } from "../login/actions";

export default async function Suspended() {
  const { t } = await getT();
  return (
    <main>
      <TopBar title={t("Espace commerçant")} />
      <h1>{t("Compte suspendu")}</h1>
      <p className="muted">{t("L'accès à ce commerce est suspendu. Contactez l'administrateur du service.")}</p>
      <form action={logout}><button className="secondary" type="submit">{t("Se déconnecter")}</button></form>
    </main>
  );
}
