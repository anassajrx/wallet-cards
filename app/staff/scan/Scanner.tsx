"use client";

import jsQR from "jsqr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Camera QR scanner (works on iPhone Safari and Android Chrome). Opens the scanned card.
export function Scanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let done = false;

    const tick = () => {
      const v = video.current, c = canvas.current;
      if (!done && v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
        const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * 480) || 480;
        c.width = w; c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(v, 0, 0, w, h);
        const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
        const token = code?.data.toLowerCase().match(/[a-f0-9]{36}/)?.[0];
        if (token) {
          done = true;
          navigator.vibrate?.(80);
          router.push(`/staff/card/${token}`);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
        raf = requestAnimationFrame(tick);
      })
      .catch(() => setError("Caméra indisponible. Autorisez l'accès à la caméra dans le navigateur."));
    if (!navigator.mediaDevices) setError("Caméra indisponible sur ce navigateur (HTTPS requis).");

    return () => {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [router]);

  return (
    <div className="scanner">
      <video ref={video} playsInline muted />
      <div className="scanner-frame" />
      <canvas ref={canvas} hidden />
      {error && <div className="error">{error}</div>}
    </div>
  );
}
