import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { adminClient } from "@/lib/supabase/admin";
import { selfStamp } from "@/lib/selfstamp";
import { StampButton } from "./StampButton";

export const dynamic = "force-dynamic";

// Opened when a customer scans the counter QR with the phone camera.
export default async function CounterCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[a-f0-9]{32}$/.test(code)) notFound();
  const db = adminClient();
  // Which program is this code for? (sticker code, or a live code)
  let { data: program } = await db.from("programs").select("slug, name, business:businesses(name)").eq("sticker_code", code).maybeSingle();
  if (!program) {
    const { data: live } = await db.from("stamp_codes")
      .select("program:programs(slug, name, business:businesses(name))").eq("code", code).maybeSingle();
    program = (live?.program as unknown as typeof program) ?? null;
  }
  if (!program) notFound();
  const biz = (program.business as unknown as { name: string }).name;
  const token = (await cookies()).get(`card_${program.slug}`)?.value;

  async function stamp() {
    "use server";
    return token ? selfStamp(token, code) : { error: "Carte introuvable sur ce téléphone." };
  }

  return (
    <main>
      <h1>{biz}</h1>
      {token ? (
        <StampButton action={stamp} cardHref={`/c/${token}`} />
      ) : (
        <div className="panel">
          <p>Ouvrez votre carte {biz} et touchez <b>Scanner le QR du comptoir</b>.</p>
          <p className="muted">Pas encore de carte ?</p>
          <Link className="btn" href={`/join/${program.slug}`}>Obtenir ma carte</Link>
        </div>
      )}
    </main>
  );
}
