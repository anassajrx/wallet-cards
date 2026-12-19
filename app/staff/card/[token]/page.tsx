import Link from "next/link";
import { notFound } from "next/navigation";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { requireStaff } from "@/lib/staff";
import { CARD_VIEW_SELECT, type CardView } from "@/lib/types";
import { StaffActions } from "./StaffActions";

export const dynamic = "force-dynamic";

export default async function StaffCardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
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
      <LoyaltyCard card={card} />
      <StaffActions token={token} kind={card.program.kind} rewardReady={card.balance >= card.program.goal} />
      <div className="panel">
        <strong>Historique</strong>
        {(events ?? []).length === 0 && <p className="muted">Aucune activité.</p>}
        {(events ?? []).map((e, i) => (
          <div className="row" key={i}>
            <span>{e.kind === "redeem" ? "Récompense offerte" : `+${e.amount}${e.kind === "self" ? " (QR comptoir)" : ""}`}</span>
            <span className="muted">{new Date(e.created_at).toLocaleString("fr-MA", { timeZone: "Africa/Casablanca" })}</span>
          </div>
        ))}
        <p className="muted">Récompenses offertes : {card.rewards_redeemed}</p>
      </div>
      <Link className="btn" href="/staff/scan">📷 Scanner la carte suivante</Link>
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
