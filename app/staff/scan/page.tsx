import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { Scanner } from "./Scanner";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  await requireStaff("/staff/scan");
  return (
    <main>
      <h1>Scanner une carte</h1>
      <p className="muted">Visez le QR code affiché sur la carte du client.</p>
      <Scanner />
      <Link className="btn secondary" href="/staff">Retour</Link>
    </main>
  );
}
