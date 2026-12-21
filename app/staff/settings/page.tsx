import Link from "next/link";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/staff";
import { adminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/env";
import { Icon } from "@/components/Icon";
import { PrintButton } from "@/components/PrintButton";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { ModeForm } from "./ModeForm";
import { regenerateSticker } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { t } = await getT();
  const { memberships } = await requireStaff("/staff/settings");
  const owned = memberships.filter((m) => m.role === "owner").map((m) => (m.business as unknown as { id: string }).id);
  const { data: businesses } = owned.length
    ? await adminClient().from("businesses")
        .select("id, name, stamp_mode, sticker_cooldown_hours, programs(id, name, sticker_code)").in("id", owned)
    : { data: [] };

  return (
    <main>
      <TopBar title={t("Réglages")} />
      {owned.length === 0 && <p className="muted">{t("Seul le propriétaire du commerce peut modifier les réglages.")}</p>}
      {await Promise.all((businesses ?? []).map(async (b) => (
        <div key={b.id}>
          {(businesses ?? []).length > 1 && <h2>{b.name}</h2>}
          {(b.programs ?? []).map((p) => (
            <Link key={p.id} className="item" href={`/staff/settings/program/${p.id}`} style={{ marginTop: 16 }}>
              <span className="tile"><Icon name="card" /></span><span>{t("Modifier ma carte")}<small>{t(p.name)}</small></span><Icon name="next" size={20} />
            </Link>
          ))}
          <ModeForm businessId={b.id} mode={b.stamp_mode} cooldown={b.sticker_cooldown_hours} />
          {b.stamp_mode === "live_qr" && <Link className="btn" href="/staff/counter">{t("Ouvrir l'écran comptoir")}</Link>}
          {b.stamp_mode === "sticker" && await Promise.all((b.programs ?? []).map(async (p) => {
            const svg = p.sticker_code ? await QRCode.toString(`${appUrl()}/s/${p.sticker_code}`, { type: "svg", margin: 1 }) : "";
            return (
              <div className="qr" id="sticker" key={p.id}>
                <strong>{t("QR à imprimer")} · {t(p.name)}</strong>
                <div dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="muted">{t("Scannez pour recevoir votre tampon")}</p>
                <PrintButton />
                <form action={regenerateSticker.bind(null, b.id, p.id)}>
                  <button className="quiet" type="submit">{t("Changer le QR (l'ancien ne marchera plus)")}</button>
                </form>
              </div>
            );
          }))}
        </div>
      )))}
      <Link className="item" href="/staff/setup/vapid" style={{ marginTop: 16 }}>
        <span className="tile"><Icon name="bell" /></span><span>{t("Configuration technique")}<small>{t("Clés des notifications")}</small></span><Icon name="next" size={20} />
      </Link>
    </main>
  );
}
