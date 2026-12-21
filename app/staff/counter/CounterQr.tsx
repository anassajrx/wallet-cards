"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/LangProvider";
import { newCounterCode, usedSince } from "./actions";

// Counter screen: a QR that changes every 25 s and works once.
export function CounterQr({ programId, kind }: { programId: string; kind: "stamps" | "points" }) {
  const t = useT();
  const [svg, setSvg] = useState("");
  const [amount, setAmount] = useState(1);
  const [error, setError] = useState("");
  const [served, setServed] = useState(0);
  const since = useRef(new Date().toISOString());
  const lastCount = useRef(0);

  const refresh = useCallback(async () => {
    const res = await newCounterCode(programId, amount);
    if ("error" in res && res.error) return setError(res.error);
    setError("");
    setSvg(await QRCode.toString(res.url!, { type: "svg", margin: 1 }));
  }, [programId, amount]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 25_000);
    return () => clearInterval(timer);
  }, [refresh]);

  // When a customer uses the code, show it and switch to a fresh code right away.
  useEffect(() => {
    const timer = setInterval(async () => {
      const n = await usedSince(programId, since.current);
      if (n > lastCount.current) {
        lastCount.current = n;
        setServed(n);
        refresh();
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [programId, refresh]);

  return (
    <div>
      {kind === "points" && (
        <div>
          <label htmlFor="amount">{t("Points pour ce client")}</label>
          <input id="amount" type="number" min={1} max={1000} value={amount}
            onChange={(e) => setAmount(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))} />
        </div>
      )}
      <div className="qr large">
        {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} style={{ width: "100%" }} /> : <p className="muted">{t("Chargement...")}</p>}
        <p className="muted">{t("Scannez avec l'appareil photo ou depuis votre carte. Le code change toutes les 25 s.")}</p>
        {served > 0 && <div className="ok">{t("Scans réussis depuis l'ouverture : {n}", { n: served })}</div>}
        {error && <div className="error">{error}</div>}
      </div>
    </div>
  );
}
