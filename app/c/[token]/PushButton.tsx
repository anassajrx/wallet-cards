"use client";

import { useEffect, useState } from "react";

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "hidden" | "ask" | "on" | "denied" | "working" | "error";

// "Activer les notifications". On iPhone this only works once the card is added to the Home Screen.
export function PushButton({ token }: { token: string }) {
  const [state, setState] = useState<State>("hidden");
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (!key || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as unknown as { standalone?: boolean }).standalone;
    if (ios && !standalone) return; // iOS: push only for Home Screen web apps
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      if (Notification.permission === "denied") setState("denied");
      else if (sub && Notification.permission === "granted") {
        setState("on");
        // Re-save in case it was created on another card or cleaned up server-side.
        fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, subscription: sub.toJSON() }) }).catch(() => {});
      } else setState("ask");
    }).catch(() => {});
  }, [key, token]);

  async function enable() {
    setState("working");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "ask");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription())
        ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key!) }));
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, subscription: sub.toJSON() }) });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "hidden") return null;
  return (
    <div className="panel">
      {state === "on" && <span className="ok">🔔 Notifications activées</span>}
      {state === "denied" && <span className="muted">Notifications bloquées. Réactivez-les dans les réglages du téléphone.</span>}
      {(state === "ask" || state === "working" || state === "error") && (
        <>
          <strong>Soyez prévenu de vos récompenses</strong>
          <button onClick={enable} disabled={state === "working"}>🔔 Activer les notifications</button>
          {state === "error" && <div className="error">Impossible d&apos;activer, réessayez.</div>}
        </>
      )}
    </div>
  );
}
