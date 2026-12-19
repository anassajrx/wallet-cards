import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { adminClient } from "@/lib/supabase/admin";
import { JoinForm } from "./JoinForm";

export const dynamic = "force-dynamic";

export default async function JoinPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = adminClient();
  const { data: program } = await db
    .from("programs").select("*, business:businesses(name)").eq("slug", slug).eq("active", true).maybeSingle();
  if (!program) notFound();

  // Already joined on this device? Open the existing card.
  const existing = (await cookies()).get(`card_${slug}`)?.value;
  if (existing) {
    const { data: card } = await db.from("cards").select("public_token").eq("public_token", existing).maybeSingle();
    if (card) redirect(`/c/${card.public_token}`);
  }

  const goal = program.kind === "stamps" ? `${program.goal} tampons` : `${program.goal} points`;
  return (
    <main>
      <h1>{program.business.name}</h1>
      <p className="muted">{program.name} : {goal} = {program.reward_text}</p>
      <JoinForm slug={slug} />
    </main>
  );
}
