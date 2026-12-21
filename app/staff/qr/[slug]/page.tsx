import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PrintButton } from "@/components/PrintButton";
import { TopBar } from "@/components/TopBar";
import { appUrl } from "@/lib/env";
import { getT } from "@/lib/lang";
import { requireStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

// Printable counter poster: customers scan it to get a card.
export default async function JoinQr({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t } = await getT();
  const { supabase } = await requireStaff(`/staff/qr/${slug}`);
  const { data: program } = await supabase
    .from("programs").select("name, reward_text, business:businesses(name)").eq("slug", slug).maybeSingle();
  if (!program) notFound();
  const svg = await QRCode.toString(`${appUrl()}/join/${slug}`, { type: "svg", margin: 1 });
  const biz = program.business as unknown as { name: string };
  return (
    <main className="center">
      <TopBar title={t("QR d'inscription")} back="/staff/qr" />
      <h1>{biz.name}</h1>
      <p>{t("Scannez pour obtenir votre carte de fidélité")}</p>
      <div className="qr large"><div dangerouslySetInnerHTML={{ __html: svg }} /></div>
      <p className="muted">{t(program.reward_text)}</p>
      <PrintButton />
    </main>
  );
}
