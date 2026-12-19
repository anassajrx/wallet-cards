"use client";

import { useRouter } from "next/navigation";
import { QrScanner } from "@/components/QrScanner";

// Staff: scan a customer's card QR and open it.
export function Scanner() {
  const router = useRouter();
  return (
    <QrScanner
      accept={(t) => t.toLowerCase().match(/[a-f0-9]{36}/)?.[0] ?? null}
      onCode={(token) => router.push(`/staff/card/${token}`)}
    />
  );
}
