import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { LoyaltyCard } from "@/components/LoyaltyCard";
import { TopBar } from "@/components/TopBar";
import { getT } from "@/lib/lang";
import { adminClient } from "@/lib/supabase/admin";
import type { CardView } from "@/lib/types";
import { JoinForm } from "./JoinForm";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t } = await getT();
  const db = adminClient();
  const { data: program } = await db
    .from("programs").select("*, business:businesses(*)").eq("slug", slug).eq("active", true).maybeSingle();
  if (!program || program.business.suspended) notFound();

  // Already joined on this device? Open the existing card.
  const existing = (await cookies()).get(`card_${slug}`)?.value;
  if (existing) {
    const { data: card } = await db.from("cards").select("public_token").eq("public_token", existing).maybeSingle();
    if (card) redirect(`/c/${card.public_token}`);
  }

  const vars = { goal: program.goal, reward: t(program.reward_text) };
  const empty = { balance: 0, customer: { first_name: t("Votre prénom"), phone: null }, program } as unknown as CardView;
  return (
    <main>
      <TopBar title={program.business.name} />
      <LoyaltyCard card={empty} />
      <h1>{t("Votre carte, en 10 secondes")}</h1>
      <p className="muted">{program.kind === "stamps" ? t("{goal} tampons = {reward}", vars) : t("{goal} points = {reward}", vars)}</p>
      <JoinForm slug={slug} />
    </main>
  );
}
