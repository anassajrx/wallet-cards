import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { businessAudience, pushConfigured } from "@/lib/push";
import { googleWalletConfigured } from "@/lib/googleWallet";
import { BroadcastForm } from "./BroadcastForm";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const { memberships } = await requireStaff("/staff/broadcast");
  const businesses = memberships.map((m) => m.business as unknown as { id: string; name: string });
  const configured = pushConfigured() || googleWalletConfigured();
  const rows = configured
    ? await Promise.all(businesses.map(async (b) => ({ ...b, customers: await businessAudience(b.id) })))
    : [];

  return (
    <main>
      <h1>Envoyer une notification</h1>
      <p className="muted">Le message arrive sur le téléphone de chaque client qui a activé les notifications.</p>
      {!configured && <div className="panel error">Les notifications ne sont pas configurées. <Link href="/staff/setup/vapid">Configurer</Link></div>}
      {rows.map((b) => (
        <div key={b.id}>
          {rows.length > 1 && <h2 style={{ fontSize: 18, marginTop: 24 }}>{b.name}</h2>}
          <BroadcastForm businessId={b.id} businessName={b.name} customers={b.customers} />
        </div>
      ))}
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
