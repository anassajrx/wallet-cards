"use client";

import { useEffect, useState } from "react";

// iPhone: explains "Add to Home Screen". Hidden once the card runs as an installed web app.
export function InstallHint() {
  const [mode, setMode] = useState<"ios" | "android" | "installed" | null>(null);
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) return setMode("installed");
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) setMode("ios");
    else if (/Android/.test(ua)) setMode("android");
  }, []);

  if (mode === "ios") return (
    <div className="panel">
      <strong>Gardez votre carte sur l&apos;écran d&apos;accueil</strong>
      <ol className="steps">
        <li>Ouvrez cette page dans <b>Safari</b></li>
        <li>Touchez <b>Partager</b> (carré avec une flèche)</li>
        <li>Choisissez <b>Sur l&apos;écran d&apos;accueil</b></li>
      </ol>
    </div>
  );
  if (mode === "android") return (
    <div className="panel">
      <strong>Gardez votre carte sur votre téléphone</strong>
      <p className="muted">Menu ⋮ du navigateur, puis « Ajouter à l&apos;écran d&apos;accueil ». Google Wallet arrive bientôt.</p>
    </div>
  );
  return null;
}
