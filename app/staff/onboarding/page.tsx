import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/staff";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { logout } from "../login/actions";
import { OnboardForm } from "./OnboardForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { t } = await getT();
  const { memberships } = await requireStaff("/staff/onboarding");
  if (memberships.length > 0) redirect("/staff");
  return (
    <main>
      <TopBar title={t("Bienvenue")} />
      <h1>{t("Votre commerce")}</h1>
      <p className="muted">{t("Nous préparons une carte selon votre type de commerce. Vous pourrez tout modifier ensuite.")}</p>
      <OnboardForm />
      <form action={logout}><button className="quiet" type="submit">{t("Se déconnecter")}</button></form>
    </main>
  );
}
