import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/staff";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

// Printable counter poster: customers scan it to get a card.
export default async function JoinQr({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireStaff(`/staff/qr/${slug}`);
  const { data: program } = await supabase
    .from("programs").select("name, reward_text, business:businesses(name)").eq("slug", slug).maybeSingle();
  if (!program) notFound();
  const svg = await QRCode.toString(`${appUrl()}/join/${slug}`, { type: "svg", margin: 1 });
  const biz = program.business as unknown as { name: string };
  return (
    <main style={{ textAlign: "center" }}>
      <h1>{biz.name}</h1>
      <p>Scannez pour obtenir votre carte de fidélité</p>
      <div className="qr"><div dangerouslySetInnerHTML={{ __html: svg }} /></div>
      <p className="muted">{program.name} · {program.reward_text}</p>
    </main>
  );
}
