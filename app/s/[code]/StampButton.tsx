"use client";

import { useState, useTransition } from "react";
import type { SelfStampResult } from "@/lib/selfstamp";

export function StampButton({ action, cardHref }: { action: () => Promise<SelfStampResult>; cardHref: string }) {
  const [result, setResult] = useState<SelfStampResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="panel">
      {!result?.ok && (
        <button disabled={pending} onClick={() => start(async () => setResult(await action()))}>
          {pending ? "Ajout..." : "Ajouter mon tampon"}
        </button>
      )}
      {result?.ok && <div className="ok">{result.ok}</div>}
      {result?.error && <div className="error">{result.error}</div>}
      <a className="btn secondary" href={cardHref}>Voir ma carte</a>
    </div>
  );
}
