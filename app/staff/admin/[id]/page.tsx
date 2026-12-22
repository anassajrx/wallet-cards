import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { SubmitButton } from "@/components/SubmitButton";
import { TopBar } from "@/components/TopBar";
import { CATEGORY_LABELS } from "@/lib/categories";
import { dateLocale } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import { requirePlatformAdmin } from "@/lib/staff";
import { openBusiness, removeMember, setSuspended } from "../actions";
import { AddMemberForm, DeleteForm, PasswordForm } from "../forms";

export const dynamic = "force-dynamic";

export default async function AdminBusiness({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requirePlatformAdmin(`/staff/admin/${id}`);
  const { lang, t } = await getT();
  const { data: b } = await db.from("businesses").select("*, programs(id, cards(count)), staff(user_id, role)").eq("id", id).maybeSingle();
  if (!b) notFound();
  const programs = (b.programs ?? []) as { id: string; cards: { count: number }[] }[];
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [{ count: visits }, team] = await Promise.all([
    db.from("stamp_events").select("id, card:cards!inner(program_id)", { count: "exact", head: true })
      .in("card.program_id", programs.map((p) => p.id)).in("kind", ["add", "self"]).gt("created_at", week),
    Promise.all(((b.staff ?? []) as { user_id: string; role: string }[]).map(async (m) => {
      const { data } = await db.auth.admin.getUserById(m.user_id);
      return { ...m, email: data.user?.email ?? "?", last: data.user?.last_sign_in_at };
    })),
  ]);
  const day = (d: string) => new Date(d).toLocaleDateString(dateLocale(lang), { timeZone: "Africa/Casablanca", dateStyle: "medium" });

  return (
    <main>
      <TopBar title={b.name} back="/staff/admin" />
      <p className="muted">{t(CATEGORY_LABELS[b.category] ?? "Autre")} · {t("Créé le {date}", { date: day(b.created_at) })}</p>
      {b.suspended && <div className="error">{t("Commerce suspendu : son équipe et ses clients ne peuvent plus ajouter de tampons.")}</div>}
      <div className="stats">
        <div><b>{programs.reduce((s, p) => s + (p.cards[0]?.count ?? 0), 0)}</b><span className="muted">{t("cartes clients")}</span></div>
        <div><b>{visits ?? 0}</b><span className="muted">{t("passages sur 7 jours")}</span></div>
      </div>
      <form action={openBusiness.bind(null, id)}><SubmitButton><Icon name="home" />{t("Ouvrir son espace")}</SubmitButton></form>
      <p className="muted">{t("Vous verrez toutes ses pages et pourrez tout modifier, comme son propriétaire.")}</p>

      <h2>{t("Comptes de connexion")}</h2>
      <div className="list">
        {team.length === 0 && <p className="muted">{t("Aucun compte. Ajoutez le propriétaire ci-dessous.")}</p>}
        {team.map((m) => (
          <details className="panel" key={m.user_id} style={{ marginTop: 0 }}>
            <summary><span><bdi>{m.email}</bdi><small className="muted">{m.role === "owner" ? t("Propriétaire") : t("Employé")} · {m.last ? t("Vu le {date}", { date: day(m.last) }) : t("Jamais connecté")}</small></span></summary>
            <PasswordForm businessId={id} userId={m.user_id} />
            <form action={removeMember.bind(null, id, m.user_id)}><button className="quiet" type="submit">{t("Retirer l'accès à ce commerce")}</button></form>
          </details>
        ))}
      </div>
      <AddMemberForm businessId={id} />

      <h2>{t("Gestion")}</h2>
      <form action={setSuspended.bind(null, id, !b.suspended)}>
        <SubmitButton className="secondary">{b.suspended ? t("Réactiver ce commerce") : t("Suspendre ce commerce")}</SubmitButton>
      </form>
      <DeleteForm businessId={id} name={b.name} />
    </main>
  );
}
