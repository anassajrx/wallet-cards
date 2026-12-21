"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useT } from "./LangProvider";

type InstallEvent = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };
type Bip = Window & { __bip?: InstallEvent | null };
type Mode = "ios-safari" | "ios-safari-new" | "ios-other" | "ios-inapp" | "android" | "android-inapp";

const DAY = 86_400_000;
const MAX_AUTO = 3; // never nag more than 3 times

export function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches
    || Boolean((navigator as unknown as { standalone?: boolean }).standalone);
}

function detect(): Mode | null {
  const ua = navigator.userAgent;
  const inApp = /Instagram|FBAN|FBAV|TikTok|musical_ly|BytedanceWebview|Snapchat|; wv\)/i.test(ua);
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    if (inApp) return "ios-inapp";
    if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return "ios-other";
    return Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0) >= 26 ? "ios-safari-new" : "ios-safari";
  }
  if (/Android/.test(ua)) return inApp ? "android-inapp" : "android";
  return null;
}

function read(key: string) {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as { at?: number; n?: number; done?: boolean }; } catch { return {}; }
}
function write(key: string, v: object) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ }
}

// Guides the user to put the page on the Home Screen, the same way on iPhone and Android.
// Android: real one-tap install when the browser offers it. iPhone: Apple only allows the manual way, so we show the steps.
// `auto` opens the sheet by itself; the inline panel always lets the user reopen it.
export function InstallGuide({ id, title, text, icon, auto = false }:
  { id: string; title: string; text: string; icon: string; auto?: boolean }) {
  const t = useT();
  const [mode, setMode] = useState<Mode | null>(null);
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const key = `install_${id}`;

  useEffect(() => {
    if (isStandalone()) return;
    const m = detect();
    const w = window as Bip;
    setMode(m);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});

    const onPrompt = () => { setEvent(w.__bip ?? null); if (!m) setMode("android"); }; // desktop Chrome too
    const onInstalled = () => { write(key, { done: true }); setDone(true); setOpen(true); };
    if (w.__bip) onPrompt();
    window.addEventListener("bip", onPrompt); // sent by the small script in app/layout.tsx
    window.addEventListener("appinstalled", onInstalled);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const s = read(key);
    if (auto && m && !s.done && (s.n ?? 0) < MAX_AUTO && Date.now() - (s.at ?? 0) > DAY) {
      // Android: leave the browser a moment to offer its one-tap install.
      timer = setTimeout(() => { write(key, { at: Date.now(), n: (s.n ?? 0) + 1 }); setOpen(true); }, m === "android" && !w.__bip ? 3000 : 1200);
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener("bip", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [auto, key]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); };
  }, [open]);

  if (!mode) return null;

  async function install() {
    if (!event) return setOpen(true);
    await event.prompt();
    const { outcome } = await event.userChoice;
    (window as Bip).__bip = null; // an event works only once
    setEvent(null);
    if (outcome === "accepted") { write(key, { done: true }); setDone(true); setOpen(true); }
    else setOpen(false);
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); } catch { /* blocked: the user can copy the address */ }
  }

  const openInChrome = () => {
    const u = new URL(window.location.href);
    window.location.href = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;end`;
  };

  const add: [IconName, string] = ["addBox", t("Choisissez « Sur l'écran d'accueil »")];
  const confirm: [IconName, string] = ["check", t("Touchez « Ajouter » pour confirmer")];
  const steps: Record<Mode, [IconName, string][]> = {
    "ios-safari": [["share", t("Touchez « Partager » dans la barre de Safari")], add, confirm],
    "ios-safari-new": [["more", t("Touchez les trois points en bas de l'écran")], ["share", t("Touchez « Partager »")], add, confirm],
    "ios-other": [["share", t("Touchez « Partager » à côté de l'adresse")], add, confirm],
    "ios-inapp": [["copy", t("Copiez le lien avec le bouton ci-dessous")], ["compass", t("Ouvrez Safari et collez le lien")]],
    android: [["dots", t("Touchez le menu ⋮ du navigateur")], ["addBox", t("Choisissez « Ajouter à l'écran d'accueil »")], confirm],
    "android-inapp": [["compass", t("Ouvrez cette page dans Chrome avec le bouton ci-dessous")]],
  };

  return (
    <>
      {!done && (
        <section className="panel install">
          <img src={icon} alt="" width={52} height={52} />
          <div>
            <strong>{title}</strong>
            <p className="muted">{text}</p>
          </div>
          <button type="button" onClick={install}><Icon name="phone" size={20} />{t("Ajouter à l'écran d'accueil")}</button>
        </section>
      )}

      {open && (
        <div className="sheet-back" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="install-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="iconbtn sheet-close" onClick={() => setOpen(false)} aria-label={t("Fermer")}><Icon name="close" /></button>
            <img src={icon} alt="" width={72} height={72} className="sheet-icon" />
            {done ? (
              <>
                <h2 id="install-title">{t("C'est ajouté !")}</h2>
                <p className="muted">{t("Ouvrez-la maintenant depuis l'icône sur votre écran d'accueil.")}</p>
                <button type="button" onClick={() => setOpen(false)}>{t("Compris")}</button>
              </>
            ) : (
              <>
                <h2 id="install-title">{title}</h2>
                <p className="muted">{text}</p>
                {mode === "android" && event ? (
                  <button type="button" onClick={install}>{t("Ajouter maintenant")}</button>
                ) : (
                  <>
                    <ol className="guide">
                      {steps[mode].map(([name, label], i) => (
                        <li key={i}><span className="guide-n">{i + 1}</span><span>{label}</span><span className="tile"><Icon name={name} /></span></li>
                      ))}
                    </ol>
                    {mode === "ios-inapp" && <button type="button" onClick={copyLink}>{copied ? t("Lien copié") : t("Copier le lien")}</button>}
                    {mode === "android-inapp" && <button type="button" onClick={openInChrome}>{t("Ouvrir dans Chrome")}</button>}
                    {mode === "ios-safari" && <div className="guide-arrow" aria-hidden="true">↓</div>}
                  </>
                )}
                <button type="button" className="quiet" onClick={() => setOpen(false)}>{t("Plus tard")}</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
