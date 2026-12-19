"use client";

import { useState } from "react";

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// Generates a Web Push (VAPID) key pair entirely in this browser. Nothing is sent anywhere.
export function VapidGenerator() {
  const [keys, setKeys] = useState<{ pub: string; priv: string } | null>(null);
  const [copied, setCopied] = useState("");
  const [cron, setCron] = useState("");

  async function generate() {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const pub = b64url(await crypto.subtle.exportKey("raw", pair.publicKey)); // 65-byte uncompressed point
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    setKeys({ pub, priv: jwk.d! }); // 32-byte private scalar, base64url (the format web-push expects)
  }

  async function copy(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(""), 1500);
  }

  const cronPanel = (
    <div className="panel">
      <strong>CRON_SECRET (rappels automatiques)</strong>
      <p className="muted">Protège l&apos;envoi quotidien des rappels aux clients inactifs.</p>
      <button className="secondary" onClick={() => setCron(b64url(crypto.getRandomValues(new Uint8Array(24))))}>Générer un secret</button>
      {cron && (
        <>
          <code style={{ wordBreak: "break-all", fontSize: 12 }}>{cron}</code>
          <button className="secondary" onClick={() => copy("cron", cron)}>{copied === "cron" ? "Copié ✓" : "Copier"}</button>
        </>
      )}
    </div>
  );

  return (
    <>
    <div className="panel">
      <button onClick={generate}>{keys ? "Générer une nouvelle paire" : "Générer les clés"}</button>
      {keys && (
        <>
          <label>NEXT_PUBLIC_VAPID_PUBLIC_KEY</label>
          <code style={{ wordBreak: "break-all", fontSize: 12 }}>{keys.pub}</code>
          <button className="secondary" onClick={() => copy("pub", keys.pub)}>{copied === "pub" ? "Copié ✓" : "Copier la clé publique"}</button>
          <label>VAPID_PRIVATE_KEY (secrète)</label>
          <code style={{ wordBreak: "break-all", fontSize: 12 }}>{keys.priv}</code>
          <button className="secondary" onClick={() => copy("priv", keys.priv)}>{copied === "priv" ? "Copié ✓" : "Copier la clé privée"}</button>
          <p className="muted">Collez-les dans Vercel, puis fermez cette page. Les clés ne sont envoyées nulle part et disparaissent en quittant la page.</p>
        </>
      )}
    </div>
    {cronPanel}
    </>
  );
}
