import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { InstallGuide } from "@/components/InstallGuide";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { TopBar } from "@/components/TopBar";
import { appUrl } from "@/lib/env";
import { getT } from "@/lib/lang";
import { getCardByToken } from "./data";
import { AutoRefresh } from "./AutoRefresh";
import { PushButton } from "./PushButton";
import { CounterScan } from "./CounterScan";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) return {};
  const { lang, t } = await getT();
  return {
    title: `${card.program.business.name} – ${t("Fidélité")}`,
    manifest: `/c/${token}/manifest.webmanifest?l=${lang}`,
    icons: { icon: `/c/${token}/icon/192`, apple: { url: `/c/${token}/icon/180`, sizes: "180x180" } },
    appleWebApp: { capable: true, title: card.program.business.name, statusBarStyle: "default" },
    robots: { index: false },
  };
}

export default async function CardPage({ params }: Props) {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) notFound();
  const { t } = await getT();
  const p = card.program;

  // Staff scan this QR with their phone camera; it opens the staff page for this card.
  const qrSvg = await QRCode.toString(`${appUrl()}/staff/card/${token}`, { type: "svg", margin: 1 });
  const left = p.goal - (card.balance % p.goal);

  return (
    <main>
      <AutoRefresh />
      <TopBar title={p.business.name} cardToken={token} />
      <LoyaltyCard card={card} />
      <h2>{card.balance >= p.goal
        ? t("Votre récompense est prête : {reward} !", { reward: t(p.reward_text) })
        : t("Plus que {left} avant : {reward}", { left, reward: t(p.reward_text) })}</h2>
      {p.business.stamp_mode !== "staff_scan" && <CounterScan token={token} />}
      <div className="qr">
        <div dangerouslySetInnerHTML={{ __html: qrSvg }} />
        <p className="muted">{t("Montrez ce code en caisse à chaque visite.")}</p>
      </div>
      <InstallGuide name={p.business.name} auto id={token.slice(0, 12)} icon={`/c/${token}/icon/192`}
        title={t("Gardez votre carte à portée de main")}
        text={t("Ajoutez-la à votre écran d'accueil : elle s'ouvre comme une application.")} />
      <PushButton token={token} />
    </main>
  );
}
