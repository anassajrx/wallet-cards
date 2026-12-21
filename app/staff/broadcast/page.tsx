import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { businessAudience, pushConfigured } from "@/lib/push";
import { googleWalletConfigured } from "@/lib/googleWallet";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { BroadcastForm } from "./BroadcastForm";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const { t } = await getT();
  const { memberships } = await requireStaff("/staff/broadcast");
  const businesses = memberships.map((m) => m.business as unknown as { id: string; name: string });
  const configured = pushConfigured() || googleWalletConfigured();
  const rows = configured
    ? await Promise.all(businesses.map(async (b) => ({ ...b, customers: await businessAudience(b.id) })))
    : [];

  return (
    <main>
      <TopBar title={t("Messages")} />
      <h1>{t("Écrire à vos clients")}</h1>
      <p className="muted">{t("Le message arrive sur le téléphone de chaque client qui a activé les notifications.")}</p>
      {!configured && <div className="error">{t("Les notifications ne sont pas configurées.")} <Link href="/staff/setup/vapid">{t("Configurer")}</Link></div>}
      {rows.map((b) => (
        <div key={b.id}>
          {rows.length > 1 && <h2>{b.name}</h2>}
          <BroadcastForm businessId={b.id} businessName={b.name} customers={b.customers} />
        </div>
      ))}
    </main>
  );
}
