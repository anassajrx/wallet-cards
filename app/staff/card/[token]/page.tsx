import Link from "next/link";
import { notFound } from "next/navigation";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { Icon } from "@/components/Icon";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { dateLocale } from "@/lib/i18n";
import { requireStaff } from "@/lib/staff";
import { CARD_VIEW_SELECT, type CardView } from "@/lib/types";
import { StaffActions } from "./StaffActions";

export const dynamic = "force-dynamic";

export default async function StaffCardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { lang, t } = await getT();
  const { supabase } = await requireStaff(`/staff/card/${token}`);
  // RLS: only returns the card if it belongs to one of this staff member's businesses.
  const { data } = await supabase.from("cards").select(CARD_VIEW_SELECT).eq("public_token", token).maybeSingle();
  const card = data as CardView | null;
  if (!card) notFound();

  const { data: events } = await supabase
    .from("stamp_events").select("kind, amount, created_at").eq("card_id", card.id)
    .order("created_at", { ascending: false }).limit(5);

  return (
    <main>
      <TopBar title={card.customer.first_name} back="/staff" />
      <LoyaltyCard card={card} />
      <StaffActions token={token} kind={card.program.kind} rewardReady={card.balance >= card.program.goal} />
      <Link className="btn secondary" href="/staff/scan"><Icon name="scan" size={20} />{t("Carte suivante")}</Link>
      <h2>{t("Historique")}</h2>
      <div className="panel rows">
        {(events ?? []).length === 0 && <p className="muted">{t("Aucune activité.")}</p>}
        {(events ?? []).map((e, i) => (
          <div className="row" key={i}>
            <span>{e.kind === "redeem" ? t("Récompense offerte") : <><bdi dir="ltr">+{e.amount}</bdi>{e.kind === "self" && ` · ${t("QR comptoir")}`}</>}</span>
            <span className="muted">{new Date(e.created_at).toLocaleString(dateLocale(lang), { timeZone: "Africa/Casablanca", dateStyle: "medium", timeStyle: "short" })}</span>
          </div>
        ))}
        <p className="muted">{t("Récompenses offertes : {n}", { n: card.rewards_redeemed })}</p>
      </div>
    </main>
  );
}
