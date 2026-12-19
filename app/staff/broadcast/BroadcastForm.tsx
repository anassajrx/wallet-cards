"use client";

import { useActionState, useState } from "react";
import { sendBroadcast, type BroadcastState } from "./actions";

export function BroadcastForm({ businessId, businessName, customers }: { businessId: string; businessName: string; customers: number }) {
  const [state, action, pending] = useActionState<BroadcastState, FormData>(sendBroadcast, {});
  const [title, setTitle] = useState(businessName);
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (state.ok) return <div className="panel"><div className="ok">{state.ok}</div><a className="btn secondary" href="/staff/broadcast">Nouveau message</a></div>;

  return (
    <form action={action} className="panel">
      <input type="hidden" name="business_id" value={businessId} />
      <label htmlFor="title">Titre</label>
      <input id="title" name="title" value={title} onChange={(e) => { setTitle(e.target.value); setConfirming(false); }} maxLength={60} required />
      <label htmlFor="body">Message</label>
      <textarea id="body" name="body" value={body} onChange={(e) => { setBody(e.target.value); setConfirming(false); }}
        maxLength={200} rows={4} required placeholder="Ex : -20% sur les pâtisseries ce week-end !" style={{ width: "100%", padding: 12, fontSize: 16, borderRadius: 10, border: "1px solid var(--line)" }} />
      <p className="muted">{body.length}/200</p>

      {customers === 0 ? (
        <p className="muted">Aucun client n&apos;a encore activé les notifications.</p>
      ) : !confirming ? (
        <button type="button" disabled={!title.trim() || !body.trim()} onClick={() => setConfirming(true)}>Continuer</button>
      ) : (
        <>
          <div className="panel" style={{ marginTop: 12 }}>
            <strong>{title}</strong>
            <div>{body}</div>
          </div>
          <button className="accent" type="submit" disabled={pending}>
            {pending ? "Envoi..." : `Envoyer à ${customers} client${customers > 1 ? "s" : ""}`}
          </button>
          <button className="secondary" type="button" onClick={() => setConfirming(false)}>Modifier</button>
        </>
      )}
      {state.error && <div className="error">{state.error}</div>}
    </form>
  );
}
