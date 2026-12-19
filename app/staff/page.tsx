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

  return (
    <main>
      <h1>Espace commerçant</h1>
      <p className="muted">Connecté : {user.email}</p>

      {memberships.length === 0 && (
        <div className="panel error">Ce compte n&apos;est lié à aucun commerce. Voir ROADMAP.md (seed staff).</div>
      )}

      <div className="panel">
        <strong>Ajouter des tampons</strong>
        <p className="muted">Scannez le QR code de la carte client avec l&apos;appareil photo du téléphone. Ou collez le code :</p>
        <form action={openCard}>
          <input name="code" placeholder="Lien ou code de la carte" autoComplete="off" />
          <button type="submit">Ouvrir la carte</button>
          {bad && <div className="error">Code invalide.</div>}
        </form>
      </div>

      {(programs ?? []).map((p) => (
        <div className="panel" key={p.slug}>
          <strong>{p.name}</strong>
          <p className="muted">Lien d&apos;inscription à mettre en QR code au comptoir :</p>
          <code style={{ wordBreak: "break-all" }}>{appUrl()}/join/{p.slug}</code>
          <Link className="btn secondary" href={`/staff/qr/${p.slug}`}>Afficher le QR d&apos;inscription</Link>
        </div>
      ))}

      <form action={logout}><button className="secondary" type="submit">Se déconnecter</button></form>
    </main>
  );
}
