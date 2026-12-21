"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/Icon";
import { useT } from "@/components/LangProvider";
import { QrScanner } from "@/components/QrScanner";
import { selfStamp, type SelfStampResult } from "@/lib/selfstamp";

const COUNTER_CODE = /\/s\/([a-f0-9]{32})/;

// Customer: scan the QR at the counter (live screen or sticker) to get a stamp.
export function CounterScan({ token }: { token: string }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<SelfStampResult | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="panel">
      {!open && (
        <button onClick={() => { setResult(null); setOpen(true); }} disabled={pending}>
          <Icon name="scan" size={20} />{t("Scanner le QR du comptoir")}
        </button>
      )}
      {open && (
        <>
          <QrScanner
            accept={(t) => t.match(COUNTER_CODE)?.[1] ?? null}
            onCode={(code) => {
              setOpen(false);
              start(async () => {
                setResult(await selfStamp(token, code));
                router.refresh();
              });
            }}
          />
          <button className="secondary" onClick={() => setOpen(false)}>{t("Annuler")}</button>
        </>
      )}
      {pending && <p className="muted">{t("Ajout du tampon...")}</p>}
      {result?.ok && <div className="ok">{result.ok}</div>}
      {result?.error && <div className="error">{result.error}</div>}
    </div>
  );
}
