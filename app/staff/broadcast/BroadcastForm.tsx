"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/LangProvider";
import { sendBroadcast, type BroadcastState } from "./actions";

export function BroadcastForm({ businessId, businessName, customers }: { businessId: string; businessName: string; customers: number }) {
  const t = useT();
  const [state, action, pending] = useActionState<BroadcastState, FormData>(sendBroadcast, {});
  const [title, setTitle] = useState(businessName);
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (state.ok) return <div><div className="ok">{state.ok}</div><a className="btn secondary" href="/staff/broadcast">{t("Nouveau message")}</a></div>;

  return (
    <form action={action}>
      <input type="hidden" name="business_id" value={businessId} />
      <label htmlFor="title">{t("Titre")}</label>
      <input dir="auto" id="title" name="title" value={title} onChange={(e) => { setTitle(e.target.value); setConfirming(false); }} maxLength={60} required />
      <label htmlFor="body">{t("Message")}</label>
      <textarea dir="auto" id="body" name="body" value={body} onChange={(e) => { setBody(e.target.value); setConfirming(false); }}
        maxLength={200} rows={4} required placeholder={t("Ex : -20% sur les pâtisseries ce week-end !")} />
      <p className="muted"><bdi dir="ltr">{body.length}/200</bdi></p>

      {customers === 0 ? (
        <p className="muted">{t("Aucun client n'a encore activé les notifications.")}</p>
      ) : !confirming ? (
        <button type="button" disabled={!title.trim() || !body.trim()} onClick={() => setConfirming(true)}>{t("Continuer")}</button>
      ) : (
        <>
          <div className="panel">
            <strong>{title}</strong>
            <div>{body}</div>
          </div>
          <button className="accent" type="submit" disabled={pending}>
            {pending ? t("Envoi...") : t("Envoyer aux clients ({n})", { n: customers })}
          </button>
          <button className="secondary" type="button" onClick={() => setConfirming(false)}>{t("Modifier")}</button>
        </>
      )}
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
