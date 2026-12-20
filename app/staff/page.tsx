import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/staff";
import { appUrl } from "@/lib/env";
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
  const { supabase, user, memberships } = await requireStaff("/staff");
  const businessIds = memberships.map((m) => (m.business as unknown as { id: string }).id);
  const { data: programs } = businessIds.length
    ? await supabase.from("programs").select("name, slug, business_id").in("business_id", businessIds)
    : { data: [] };

  // Recent activity across this staff member's businesses (RLS limits it to their cards).
  const { data: recent } = await supabase
    .from("stamp_events")
    .select("kind, amount, created_at, card:cards(public_token, customer:customers(first_name))")
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <main>
      <h1>Espace commerçant</h1>
      <p className="muted">Connecté : {user.email}</p>

      {memberships.length === 0 && (
        <div className="panel">
          <p>Ce compte n&apos;est lié à aucun commerce.</p>
          <Link className="btn" href="/staff/onboarding">Créer mon commerce</Link>
        </div>
      )}

      <div className="panel">
        <strong>Ajouter des tampons ou des points</strong>
        <Link className="btn" href="/staff/scan">📷 Scanner une carte</Link>
        <p className="muted">Ou collez le lien / code de la carte :</p>
        <form action={openCard}>
          <input name="code" placeholder="Lien ou code de la carte" autoComplete="off" />
          <button className="secondary" type="submit">Ouvrir la carte</button>
          {bad && <div className="error">Code invalide.</div>}
        </form>
      </div>

      <div className="panel">
        <strong>Activité récente</strong>
        {(recent ?? []).length === 0 && <p className="muted">Aucune activité pour l&apos;instant.</p>}
        {(recent ?? []).map((e, i) => {
          const card = e.card as unknown as { public_token: string; customer: { first_name: string } } | null;
          return (
            <Link className="row" key={i} href={card ? `/staff/card/${card.public_token}` : "/staff"} style={{ color: "inherit", textDecoration: "none" }}>
              <span>{card?.customer.first_name ?? "?"} · {e.kind === "redeem" ? "🎁 récompense" : `+${e.amount}${e.kind === "self" ? " (QR)" : ""}`}</span>
              <span className="muted">{new Date(e.created_at).toLocaleString("fr-MA", { timeZone: "Africa/Casablanca", dateStyle: "short", timeStyle: "short" })}</span>
            </Link>
          );
        })}
      </div>

      {(programs ?? []).map((p) => (
        <div className="panel" key={p.slug}>
          <strong>{p.name}</strong>
          <p className="muted">Lien d&apos;inscription à mettre en QR code au comptoir :</p>
          <code style={{ wordBreak: "break-all" }}>{appUrl()}/join/{p.slug}</code>
          <Link className="btn secondary" href={`/staff/qr/${p.slug}`}>Afficher le QR d&apos;inscription</Link>
        </div>
      ))}

      <Link className="btn" href="/staff/broadcast">🔔 Envoyer une notification</Link>
      <Link className="btn secondary" href="/staff/counter">Écran comptoir (QR en direct)</Link>
      <Link className="btn secondary" href="/staff/settings">⚙️ Réglages</Link>
      <Link className="btn secondary" href="/staff/setup/vapid">Configurer les notifications</Link>
      <form action={logout}><button className="secondary" type="submit">Se déconnecter</button></form>
    </main>
  );
}
