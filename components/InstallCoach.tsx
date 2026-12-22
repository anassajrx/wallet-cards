"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useT } from "./LangProvider";

export type CoachMode = "ios-safari" | "ios-safari-new" | "ios-other" | "android";
type Scene = "button" | "menu" | "more" | "list" | "confirm" | "home";

// Words shown by the phone itself: they follow the phone's language, not the app's.
const PHONE = {
  fr: { share: "Partager", more: "Voir plus", ios: "Sur l'écran d'accueil", android: "Ajouter à l'écran d'accueil", add: "Ajouter", install: "Installer", copy: "Copier", fav: "Ajouter aux favoris", tab: "Nouvel onglet", hist: "Historique" },
  ar: { share: "مشاركة", more: "عرض المزيد", ios: "إضافة إلى الشاشة الرئيسية", android: "إضافة إلى الشاشة الرئيسية", add: "إضافة", install: "تثبيت", copy: "نسخ", fav: "إضافة إلى المفضلة", tab: "علامة تبويب جديدة", hist: "السجل" },
  en: { share: "Share", more: "View More", ios: "Add to Home Screen", android: "Add to Home screen", add: "Add", install: "Install", copy: "Copy", fav: "Add to Favorites", tab: "New tab", hist: "History" },
};
const phoneLang = (): keyof typeof PHONE => {
  const l = navigator.language.slice(0, 2).toLowerCase();
  return l === "ar" || l === "en" ? l : "fr";
};

// Where the browser's own button sits, so the arrow can point at it.
function spot(mode: CoachMode, rtl: boolean) {
  const ua = navigator.userAgent;
  const end = rtl ? "left" : "right";
  if (mode === "ios-safari") return /iPhone|iPod/.test(ua) ? "bottom center" : `top ${end}`;
  if (mode === "ios-safari-new") return /iPhone|iPod/.test(ua) ? `bottom ${end}` : `top ${end}`;
  return /SamsungBrowser/.test(ua) ? `bottom ${end}` : `top ${end}`;
}

const Tap = () => <i className="tap" />;

// One guided screen: an arrow on the browser's real button, and a small phone that plays the next taps.
export function InstallCoach({ mode, icon, name, onClose }: { mode: CoachMode; icon: string; name: string; onClose: () => void }) {
  const t = useT();
  const [lang] = useState(phoneLang);
  const [at] = useState(() => spot(mode, lang === "ar"));
  const [i, setI] = useState(0);
  const [first, setFirst] = useState(0); // the loop restarts here
  const w = PHONE[lang];
  const android = mode === "android";
  const add = android ? w.android : w.ios;
  const button: IconName = mode === "ios-safari-new" ? "more" : android ? "dots" : "share";

  const scenes: [Scene, string][] = [
    ["button", t("Touchez ce bouton")],
    ...(mode === "ios-safari-new" ? [["menu", t("Touchez « {label} »", { label: w.share })] as [Scene, string]] : []),
    // Since iOS 26 the share menu hides "Add to Home Screen" behind a "more" button.
    ...(mode === "ios-safari-new" ? [["more", t("Touchez « {label} »", { label: w.more })] as [Scene, string]] : []),
    ...(mode === "ios-other" ? [["more", t("Touchez « {label} » si vous le voyez", { label: w.more })] as [Scene, string]] : []),
    ["list", android ? t("Touchez « {label} »", { label: add }) : t("Descendez, puis touchez « {label} »", { label: add })],
    ["confirm", t("Touchez « {label} »", { label: android ? w.install : w.add })],
    ["home", t("C'est prêt ! Ouvrez-la depuis son icône.")],
  ];
  const count = scenes.length;

  useEffect(() => {
    const timer = setTimeout(() => setI(i + 1 < count ? i + 1 : first), i === count - 1 ? 2600 : 3200);
    return () => clearTimeout(timer);
  }, [i, first, count]);

  // The browser menu took the focus: the first tap is done, play only what comes next.
  useEffect(() => {
    const next = () => { setFirst(1); setI((n) => Math.max(n, 1)); };
    window.addEventListener("blur", next);
    return () => window.removeEventListener("blur", next);
  }, []);

  const scene = scenes[i][0];
  const [edge, side] = at.split(" ");
  const pointer = (
    <div className={`point ${edge} ${side}`}>
      <span className="point-text">{t("Touchez ici pour commencer")} <Icon name={button} size={22} /></span>
      <svg className="point-arrow" width="44" height="64" viewBox="0 0 44 64" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 4v54M5 41l17 17 17-17" />
      </svg>
    </div>
  );

  return (
    <div className={`coach at-${edge}`} role="dialog" aria-modal="true" aria-label={t("Ajouter à l'écran d'accueil")}>
      {edge === "top" && pointer}
      <button type="button" className="iconbtn coach-close" onClick={onClose} aria-label={t("Fermer")}><Icon name="close" /></button>

      <div className="coach-body">
        <div className="demo" dir={lang === "ar" ? "rtl" : "ltr"} aria-hidden="true">
          <div className="demo-screen" key={scene}>
            {scene !== "home" ? (
              <>
                <div className={`demo-bar ${edge} ${side}`}>
                  <span className="demo-url">wallet</span>
                  <span className={scene === "button" ? "demo-btn hit" : "demo-btn"}><Icon name={button} size={16} />{scene === "button" && <Tap />}</span>
                </div>
                <div className="demo-card"><img src={icon} alt="" /><b>{name}</b></div>
                {scene === "menu" && (
                  <div className="demo-pop bottom">
                    <span className="hit"><Icon name="share" size={14} />{w.share}<Tap /></span>
                    <span><Icon name="addBox" size={14} />{w.tab}</span>
                  </div>
                )}
                {scene === "more" && (
                  <div className="demo-sheet short">
                    <div className="demo-app"><img src={icon} alt="" /><b>{name}</b></div>
                    <div className="demo-round">
                      <span><i><Icon name="copy" size={14} /></i>{w.copy}</span>
                      <span><i><Icon name="bell" size={14} /></i>…</span>
                      <span><i className="hit"><Icon name="down" size={14} /><Tap /></i>{w.more}</span>
                    </div>
                  </div>
                )}
                {scene === "list" && (android ? (
                  <div className={`demo-pop ${edge}`}>
                    <span>{w.tab}</span><span>{w.hist}</span>
                    <span className="hit"><Icon name="phone" size={14} />{add}<Tap /></span>
                  </div>
                ) : (
                  <div className="demo-sheet"><div className="demo-scroll">
                    <span>{w.copy}<Icon name="copy" size={14} /></span>
                    <span>{w.fav}<Icon name="check" size={14} /></span>
                    <span className="hit">{add}<Icon name="addBox" size={14} /><Tap /></span>
                  </div></div>
                ))}
                {scene === "confirm" && (
                  <div className={android ? "demo-dialog" : "demo-dialog ios"}>
                    <div className="demo-app"><img src={icon} alt="" /><b>{name}</b></div>
                    <span className="demo-ok hit">{android ? w.install : w.add}<Tap /></span>
                  </div>
                )}
              </>
            ) : (
              <div className="demo-home">
                {Array.from({ length: 6 }, (_, k) => <i key={k} />)}
                <div className="drop"><img src={icon} alt="" /><small>{name}</small></div>
              </div>
            )}
          </div>
        </div>
        <p className="coach-text" key={i}>{scenes[i][1]}</p>
        <div className="coach-steps">
          {scenes.map(([s, label], k) => (
            <button key={s} type="button" aria-label={`${k + 1}. ${label}`} aria-current={k === i ? "step" : undefined} onClick={() => setI(k)}><i /></button>
          ))}
        </div>
      </div>
      {edge === "bottom" && pointer}
    </div>
  );
}
