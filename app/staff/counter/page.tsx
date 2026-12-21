import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { CounterQr } from "./CounterQr";

export const dynamic = "force-dynamic";

export default async function CounterPage() {
  const { t } = await getT();
  const { supabase, memberships } = await requireStaff("/staff/counter");
  const ids = memberships.map((m) => (m.business as unknown as { id: string }).id);
  const { data: programs } = ids.length
    ? await supabase.from("programs").select("id, name, kind, business:businesses(name, stamp_mode)").in("business_id", ids).eq("active", true)
    : { data: [] };

  return (
    <main>
      <TopBar title={t("Écran comptoir")} back="/staff/qr" />
      {(programs ?? []).map((p) => {
        const b = p.business as unknown as { name: string; stamp_mode: string };
        return (
          <div key={p.id}>
            <p className="muted">{b.name} · {t(p.name)}</p>
            {b.stamp_mode === "live_qr"
              ? <CounterQr programId={p.id} kind={p.kind as "stamps" | "points"} />
              : <div className="panel">{t("Le mode « QR du comptoir en direct » n'est pas activé.")} <Link href="/staff/settings">{t("Réglages")}</Link></div>}
          </div>
        );
      })}
    </main>
  );
}
