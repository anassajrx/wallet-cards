"use client";

import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";
import { useT } from "./LangProvider";

// Camera QR scanner (iPhone Safari, Android Chrome). Calls onCode once with the first
// decoded text that `accept` returns a value for.
export function QrScanner({ accept, onCode }: { accept: (text: string) => string | null; onCode: (value: string) => void }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const cb = useRef({ accept, onCode });
  cb.current = { accept, onCode };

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
        const value = code ? cb.current.accept(code.data) : null;
        if (value) {
          done = true;
          navigator.vibrate?.(80);
          stream?.getTracks().forEach((t) => t.stop());
          cb.current.onCode(value);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    if (!navigator.mediaDevices) setError("Caméra indisponible sur ce navigateur.");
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
      .catch(() => setError("Caméra indisponible. Autorisez l'accès à la caméra."));

    return () => {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="scanner">
      <video ref={video} playsInline muted />
      <div className="scanner-frame" />
      <canvas ref={canvas} hidden />
      {error && <div className="error">{t(error)}</div>}
    </div>
  );
}
