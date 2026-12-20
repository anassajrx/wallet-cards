import Link from "next/link";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/env";
import { ModeForm } from "./ModeForm";
import { regenerateSticker } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { memberships } = await requireStaff("/staff/settings");
  const owned = memberships.filter((m) => m.role === "owner").map((m) => (m.business as unknown as { id: string }).id);
  const { data: businesses } = owned.length
    ? await adminClient().from("businesses")
        .select("id, name, stamp_mode, sticker_cooldown_hours, programs(id, name, sticker_code)").in("id", owned)
    : { data: [] };

  return (
    <main>
      <h1>Réglages</h1>
      {owned.length === 0 && <p className="muted">Seul le propriétaire du commerce peut modifier les réglages.</p>}
      {await Promise.all((businesses ?? []).map(async (b) => (
        <div key={b.id}>
          {(businesses ?? []).length > 1 && <h2 style={{ fontSize: 18 }}>{b.name}</h2>}
          {(b.programs ?? []).map((p) => (
            <Link key={p.id} className="btn" href={`/staff/settings/program/${p.id}`}>🎨 Modifier la carte « {p.name} »</Link>
          ))}
          <ModeForm businessId={b.id} mode={b.stamp_mode} cooldown={b.sticker_cooldown_hours} />
          {b.stamp_mode === "live_qr" && <Link className="btn" href="/staff/counter">Ouvrir l&apos;écran comptoir</Link>}
          {b.stamp_mode === "sticker" && await Promise.all((b.programs ?? []).map(async (p) => {
            const svg = p.sticker_code ? await QRCode.toString(`${appUrl()}/s/${p.sticker_code}`, { type: "svg", margin: 1 }) : "";
            return (
              <div className="qr" key={p.id}>
                <strong>QR à imprimer · {p.name}</strong>
                <div dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="muted">Faites une capture d&apos;écran et imprimez-la. Scannez pour recevoir votre tampon.</p>
                <form action={regenerateSticker.bind(null, b.id, p.id)}>
                  <button className="secondary" type="submit">Changer le QR (l&apos;ancien ne marchera plus)</button>
                </form>
              </div>
            );
          }))}
        </div>
      )))}
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
