"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/LangProvider";
import { saveStampMode, type SettingsState } from "./actions";

const MODES = [
  { id: "staff_scan", title: "Le personnel scanne la carte du client", text: "Le client montre sa carte, vous la scannez." },
  { id: "live_qr", title: "QR du comptoir en direct", text: "Un téléphone ou une tablette affiche un QR qui change toutes les 25 s. Le client le scanne." },
  { id: "sticker", title: "QR imprimé (autocollant)", text: "Un QR fixe au comptoir. Un tampon par client toutes les N heures." },
];

export function ModeForm({ businessId, mode, cooldown }: { businessId: string; mode: string; cooldown: number }) {
  const t = useT();
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveStampMode, {});
  const [current, setCurrent] = useState(mode);
  return (
    <form action={action} className="panel">
      <input type="hidden" name="business_id" value={businessId} />
      <strong>{t("Comment le client reçoit ses tampons")}</strong>
      {MODES.map((m) => (
        <label key={m.id} className="choice">
          <input type="radio" name="stamp_mode" value={m.id} checked={current === m.id} onChange={() => setCurrent(m.id)} />
          <span>{t(m.title)}<span className="muted">{t(m.text)}</span></span>
        </label>
      ))}
      {current === "sticker" && (
        <>
          <label htmlFor="cooldown">{t("Délai entre deux tampons (heures)")}</label>
          <input id="cooldown" name="cooldown" type="number" min={1} max={720} defaultValue={cooldown} />
        </>
      )}
      {current !== "sticker" && <input type="hidden" name="cooldown" value={cooldown} />}
      <p className="muted">{t("Le scan de la carte par le personnel fonctionne toujours, quel que soit le mode.")}</p>
      <button type="submit" disabled={pending}>{t("Enregistrer")}</button>
      {state.ok && <div className="ok">{state.ok}</div>}
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
