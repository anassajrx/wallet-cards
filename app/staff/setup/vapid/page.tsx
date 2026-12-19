import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { VapidGenerator } from "./VapidGenerator";
import { googleWalletConfigured } from "@/lib/googleWallet";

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
      <div className="panel">
        <strong>Google Wallet (Android)</strong>
        {googleWalletConfigured()
          ? <p className="ok">Configuré ✓ Le bouton « Ajouter à Google Wallet » apparaît sur les cartes.</p>
          : <p className="muted">Pas encore configuré : ajoutez GOOGLE_WALLET_ISSUER_ID et GOOGLE_WALLET_SERVICE_ACCOUNT_JSON dans Vercel (voir ROADMAP.md).</p>}
        <p className="muted">Cron des rappels : {process.env.CRON_SECRET ? "configuré ✓" : "pas encore configuré"}</p>
      </div>
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
