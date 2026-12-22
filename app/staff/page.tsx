import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { InstallGuide } from "@/components/InstallGuide";
import { TopBar } from "@/components/TopBar";
import { dateLocale } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import { isPlatformAdmin, requireStaff } from "@/lib/staff";
import { AutoRefresh } from "../c/[token]/AutoRefresh";
import { logout } from "./login/actions";

export const dynamic = "force-dynamic";

async function openCard(form: FormData) {
  "use server";
  // Accepts a pasted card link or the raw code.
  const raw = String(form.get("code") || "").trim().toLowerCase();
  const m = raw.match(/[a-f0-9]{36}/);
  redirect(m ? `/staff/card/${m[0]}` : "/staff?bad=1");
}

export default async function StaffHome({ searchParams }: { searchParams: Promise<{ bad?: string }> }) {
  const { bad } = await searchParams;
  const { lang, t } = await getT();
  const { supabase, user, memberships } = await requireStaff("/staff");
  const admin = await isPlatformAdmin(user.id);
  if (memberships.length === 0) redirect(admin ? "/staff/admin" : "/staff/onboarding");
  const ids = memberships.map((m) => m.business.id);

  // Filtered by business: a super admin's session can read every business.
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [{ count: cards }, { count: visits }, { data: recent }] = await Promise.all([
    supabase.from("cards").select("id, program:programs!inner(business_id)", { count: "exact", head: true }).in("program.business_id", ids),
    supabase.from("stamp_events").select("id, card:cards!inner(program:programs!inner(business_id))", { count: "exact", head: true })
      .in("card.program.business_id", ids).in("kind", ["add", "self"]).gt("created_at", week),
    supabase.from("stamp_events")
      .select("kind, amount, created_at, card:cards!inner(public_token, customer:customers(first_name), program:programs!inner(business_id))")
      .in("card.program.business_id", ids)
      .order("created_at", { ascending: false }).limit(10),
  ]);

  return (
    <main>
      <AutoRefresh seconds={20} />
      <TopBar title={memberships[0].business.name} />
      <div className="stats">
        <div><b>{cards ?? 0}</b><span className="muted">{t("cartes clients")}</span></div>
        <div><b>{visits ?? 0}</b><span className="muted">{t("passages sur 7 jours")}</span></div>
      </div>
      <Link className="btn" href="/staff/scan"><Icon name="scan" />{t("Scanner une carte")}</Link>

      <InstallGuide id="staff" icon="/icon/192" title={t("Votre espace sur l'écran d'accueil")}
        text={t("Ouvrez la caisse fidélité en un geste, comme une application.")} />

      <h2>{t("Activité récente")}</h2>
      <div className="panel rows">
        {(recent ?? []).length === 0 && <p className="muted">{t("Aucune activité. Affichez votre QR code pour inscrire vos premiers clients.")}</p>}
        {(recent ?? []).map((e, i) => {
          const card = e.card as unknown as { public_token: string; customer: { first_name: string } } | null;
          return (
            <Link className="row" key={i} href={card ? `/staff/card/${card.public_token}` : "/staff"}>
              <span><bdi>{card?.customer.first_name ?? "?"}</bdi> · {e.kind === "redeem" ? t("récompense offerte") : <bdi dir="ltr">+{e.amount}</bdi>}</span>
              <span className="muted">{new Date(e.created_at).toLocaleString(dateLocale(lang), { timeZone: "Africa/Casablanca", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </Link>
          );
        })}
      </div>

      <h2>{t("La caméra ne marche pas ?")}</h2>
      <form action={openCard}>
        <label htmlFor="code">{t("Collez le lien ou le code de la carte")}</label>
        <input id="code" name="code" autoComplete="off" required />
        <button className="secondary" type="submit">{t("Ouvrir la carte")}</button>
        {bad && <div className="error" role="alert">{t("Code invalide.")}</div>}
      </form>

      {admin && (
        <Link className="item" href="/staff/admin" style={{ marginTop: 24 }}>
          <span className="tile"><Icon name="settings" /></span><span>{t("Super admin")}<small>{t("Gérer tous les commerces")}</small></span><Icon name="next" size={20} />
        </Link>
      )}

      <form action={logout}><button className="quiet" type="submit"><span>{t("Se déconnecter")} (<bdi>{user.email}</bdi>)</span></button></form>
    </main>
  );
}
