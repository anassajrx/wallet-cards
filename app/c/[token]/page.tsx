import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { appUrl } from "@/lib/env";
import { getCardByToken } from "./data";
import { AutoRefresh } from "./AutoRefresh";
import { InstallHint } from "./InstallHint";
import { PushButton } from "./PushButton";
import { CounterScan } from "./CounterScan";
import { GoogleWalletButton } from "./GoogleWalletButton";
import { googleWalletConfigured } from "@/lib/googleWallet";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) return {};
  return {
    title: `${card.program.business.name} – Fidélité`,
    manifest: `/c/${token}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: card.program.business.name, statusBarStyle: "default" },
    robots: { index: false },
  };
}

export default async function CardPage({ params }: Props) {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) notFound();

  // Staff scan this QR with their phone camera; it opens the staff page for this card.
  const qrSvg = await QRCode.toString(`${appUrl()}/staff/card/${token}`, { type: "svg", margin: 1 });

  return (
    <main>
      <AutoRefresh />
      <LoyaltyCard card={card} />
      {card.program.business.stamp_mode !== "staff_scan" && <CounterScan token={token} />}
      <div className="qr">
        <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <p className="muted">{card.program.business.stamp_mode === "staff_scan" ? "Montrez ce code en caisse pour recevoir vos" : "Ou montrez ce code en caisse pour recevoir vos"} {card.program.kind === "stamps" ? "tampons" : "points"}.</p>
      </div>
      {googleWalletConfigured() && <GoogleWalletButton token={token} saved={Boolean(card.google_object_id)} />}
      <PushButton token={token} />
      <InstallHint />
    </main>
  );
}
