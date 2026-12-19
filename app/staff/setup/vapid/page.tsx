import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { VapidGenerator } from "./VapidGenerator";

export const dynamic = "force-dynamic";

export default async function VapidSetup() {
  await requireStaff("/staff/setup/vapid");
  const configured = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
  return (
    <main>
      <h1>Clés des notifications</h1>
      {configured
        ? <p className="ok">Les notifications sont déjà configurées sur ce site.</p>
        : <p className="muted">Les notifications ne sont pas encore configurées.</p>}
      <ol className="steps">
        <li>Touchez <b>Générer les clés</b>.</li>
        <li>Dans Vercel &gt; Settings &gt; Environment Variables, ajoutez <code>NEXT_PUBLIC_VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code> et <code>VAPID_SUBJECT</code> = <code>mailto:</code> + votre email.</li>
        <li>Pour les rappels automatiques, ajoutez aussi <code>CRON_SECRET</code> (bouton plus bas).</li>
        <li>Redéployez le site (Deployments &gt; ⋯ &gt; Redeploy).</li>
      </ol>
      <VapidGenerator />
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
