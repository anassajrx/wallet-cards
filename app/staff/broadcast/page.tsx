import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { businessSubscriptions, pushConfigured } from "@/lib/push";
import { BroadcastForm } from "./BroadcastForm";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const { memberships } = await requireStaff("/staff/broadcast");
  const businesses = memberships.map((m) => m.business as unknown as { id: string; name: string });
  const configured = pushConfigured();
  const rows = configured
    ? await Promise.all(businesses.map(async (b) => {
        const subs = await businessSubscriptions(b.id);
        return { ...b, customers: new Set(subs.map((s) => s.card_id)).size };
      }))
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
