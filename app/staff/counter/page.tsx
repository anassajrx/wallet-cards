import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { CounterQr } from "./CounterQr";

export const dynamic = "force-dynamic";

export default async function CounterPage() {
  const { supabase, memberships } = await requireStaff("/staff/counter");
  const ids = memberships.map((m) => (m.business as unknown as { id: string }).id);
  const { data: programs } = ids.length
    ? await supabase.from("programs").select("id, name, kind, business:businesses(name, stamp_mode)").in("business_id", ids).eq("active", true)
    : { data: [] };

  return (
    <main>
      <h1>Écran comptoir</h1>
      {(programs ?? []).map((p) => {
        const b = p.business as unknown as { name: string; stamp_mode: string };
        return (
          <div key={p.id}>
            <p className="muted">{b.name} · {p.name}</p>
            {b.stamp_mode === "live_qr"
              ? <CounterQr programId={p.id} kind={p.kind as "stamps" | "points"} />
              : <div className="panel">Le mode « QR du comptoir en direct » n&apos;est pas activé. <Link href="/staff/settings">Réglages</Link></div>}
          </div>
        );
      })}
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
