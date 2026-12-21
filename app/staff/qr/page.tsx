import Link from "next/link";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { requireStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

// All QR codes of the business: sign-up poster per card, live counter screen.
export default async function QrHome() {
  const { t } = await getT();
  const { supabase, memberships } = await requireStaff("/staff/qr");
  const ids = memberships.map((m) => (m.business as unknown as { id: string }).id);
  const { data: programs } = ids.length
    ? await supabase.from("programs").select("name, slug, business:businesses(name, stamp_mode)").in("business_id", ids).eq("active", true)
    : { data: [] };
  const mode = (m: string) => (programs ?? []).some((p) => (p.business as unknown as { stamp_mode: string }).stamp_mode === m);
  return (
    <main>
      <TopBar title={t("QR codes")} />
      <div className="list">
        {(programs ?? []).map((p) => (
          <Link className="item" key={p.slug} href={`/staff/qr/${p.slug}`}>
            <span className="tile"><Icon name="qr" /></span>
            <span>{t("QR d'inscription")}<small>{(p.business as unknown as { name: string }).name} · {t(p.name)}</small></span>
            <Icon name="next" size={20} />
          </Link>
        ))}
        {mode("live_qr") && (
          <Link className="item" href="/staff/counter">
            <span className="tile"><Icon name="phone" /></span>
            <span>{t("Écran comptoir")}<small>{t("QR en direct, à scanner par le client")}</small></span>
            <Icon name="next" size={20} />
          </Link>
        )}
        {mode("sticker") && (
          <Link className="item" href="/staff/settings#sticker">
            <span className="tile"><Icon name="print" /></span>
            <span>{t("QR à imprimer")}<small>{t("Autocollant pour recevoir un tampon")}</small></span>
            <Icon name="next" size={20} />
          </Link>
        )}
      </div>
      <p className="muted">{t("Posez le QR d'inscription au comptoir : le client le scanne une seule fois pour obtenir sa carte.")}</p>
    </main>
  );
}
