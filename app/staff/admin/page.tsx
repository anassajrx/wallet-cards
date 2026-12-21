import Link from "next/link";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/TopBar";
import { CATEGORY_LABELS } from "@/lib/categories";
import { getT } from "@/lib/lang";
import { requirePlatformAdmin } from "@/lib/staff";
import { logout } from "../login/actions";

export const dynamic = "force-dynamic";

type Row = { id: string; name: string; category: string; suspended: boolean; programs: { cards: { count: number }[] }[] };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db, user } = await requirePlatformAdmin();
  const { t } = await getT();
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();

  let list = db.from("businesses").select("id, name, category, suspended, programs(cards(count))").order("created_at", { ascending: false }).limit(200);
  if (q) list = list.ilike("name", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  const [{ data }, { count: businesses }, { count: cards }, { count: visits }] = await Promise.all([
    list,
    db.from("businesses").select("id", { count: "exact", head: true }),
    db.from("cards").select("id", { count: "exact", head: true }),
    db.from("stamp_events").select("id", { count: "exact", head: true }).in("kind", ["add", "self"]).gt("created_at", week),
  ]);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <main>
      <TopBar title={t("Super admin")} />
      <div className="stats three">
        <div><b>{businesses ?? 0}</b><span className="muted">{t("commerces")}</span></div>
        <div><b>{cards ?? 0}</b><span className="muted">{t("cartes clients")}</span></div>
        <div><b>{visits ?? 0}</b><span className="muted">{t("passages sur 7 jours")}</span></div>
      </div>
      <Link className="btn" href="/staff/admin/new"><Icon name="addBox" />{t("Créer un commerce")}</Link>
      <form>
        <label htmlFor="q">{t("Rechercher un commerce")}</label>
        <input dir="auto" id="q" name="q" type="search" defaultValue={q} enterKeyHint="search" />
      </form>
      <div className="list">
        {rows.length === 0 && <p className="muted">{t("Aucun commerce trouvé.")}</p>}
        {rows.map((b) => {
          const n = b.programs.reduce((s, p) => s + (p.cards[0]?.count ?? 0), 0);
          return (
            <Link className="item" key={b.id} href={`/staff/admin/${b.id}`}>
              <span className="tile"><Icon name="card" /></span>
              <span><bdi>{b.name}</bdi><small>{t(CATEGORY_LABELS[b.category] ?? "Autre")} · {t("Cartes : {n}", { n })}{b.suspended && ` · ${t("Suspendu")}`}</small></span>
              <Icon name="next" size={20} />
            </Link>
          );
        })}
      </div>
      <form action={logout}><button className="quiet" type="submit"><span>{t("Se déconnecter")} (<bdi>{user.email}</bdi>)</span></button></form>
    </main>
  );
}
