import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { requireStaff } from "@/lib/staff";
import { Scanner } from "./Scanner";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  await requireStaff("/staff/scan");
  const { t } = await getT();
  return (
    <main>
      <TopBar title={t("Scanner une carte")} back="/staff" />
      <Scanner />
      <p className="muted center">{t("Visez le QR code affiché sur la carte du client.")}</p>
    </main>
  );
}
