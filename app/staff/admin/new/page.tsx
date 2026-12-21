import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { requirePlatformAdmin } from "@/lib/staff";
import { NewBusinessForm } from "../forms";

export const dynamic = "force-dynamic";

export default async function NewBusiness() {
  await requirePlatformAdmin("/staff/admin/new");
  const { t } = await getT();
  return (
    <main>
      <TopBar title={t("Créer un commerce")} back="/staff/admin" />
      <NewBusinessForm />
    </main>
  );
}
