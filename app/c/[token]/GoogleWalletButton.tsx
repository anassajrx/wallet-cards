"use client";

import { useEffect, useState } from "react";

// Shown on Android/desktop (Google Wallet isn't available on iPhone).
export function GoogleWalletButton({ token, saved }: { token: string; saved: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!/iPhone|iPad|iPod/.test(navigator.userAgent)), []);
  if (!show) return null;
  return (
    <div className="panel">
      <a className="btn" href={`/c/${token}/google-wallet`} style={{ background: "#000" }}>
        {saved ? "Ouvrir dans Google Wallet" : "Ajouter à Google Wallet"}
      </a>
      <p className="muted">Votre carte se met à jour toute seule dans Google Wallet.</p>
    </div>
  );
}
