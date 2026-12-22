"use client";

import { useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useT } from "./LangProvider";

export type StepsMode = "ios" | "ios-old" | "android";

// Button names as the phone shows them: they follow the phone's language, not the app's.
const PHONE = {
  fr: { share: "Partager", more: "Voir plus", ios: "Sur l'écran d'accueil", android: "Ajouter à l'écran d'accueil", add: "Ajouter", install: "Installer" },
  ar: { share: "مشاركة", more: "عرض المزيد", ios: "إضافة إلى الشاشة الرئيسية", android: "إضافة إلى الشاشة الرئيسية", add: "إضافة", install: "تثبيت" },
  en: { share: "Share", more: "View More", ios: "Add to Home Screen", android: "Add to Home screen", add: "Add", install: "Install" },
};
const phoneLang = (): keyof typeof PHONE => {
  const l = navigator.language.slice(0, 2).toLowerCase();
  return l === "ar" || l === "en" ? l : "fr";
};

type Step = { text: string; icon?: IconName; label?: string; blue?: boolean; note?: string };

// Still picture of each button to tap, in order. It never says where a button is: browsers put it in different places.
export function InstallSteps({ mode }: { mode: StepsMode }) {
  const t = useT();
  const [w] = useState(() => PHONE[phoneLang()]);

  const steps: Step[] = mode === "android"
    ? [
        { text: t("Touchez le menu du navigateur"), icon: /SamsungBrowser/.test(navigator.userAgent) ? "menu" : "dots" },
        { text: t("Touchez"), icon: "phone", label: w.android },
        { text: t("Confirmez"), label: w.install, blue: true },
      ]
    : [
        { text: t("Touchez"), icon: "share", note: t("Pas visible ? Touchez d'abord ••• puis « {label} ».", { label: w.share }) },
        ...(mode === "ios" ? [{ text: t("Touchez"), icon: "down" as const, label: w.more, note: t("Pas de bouton « {label} » ? Passez à la suite.", { label: w.more }) }] : []),
        { text: t("Descendez et touchez"), icon: "addBox", label: w.ios },
        { text: t("Confirmez"), label: w.add, blue: true },
      ];

  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={i}>
          <span className="guide-n">{i + 1}</span>
          <div>
            <span className="steps-row">
              {s.text}
              <span className={s.blue ? "key blue" : "key"}>{s.icon && <Icon name={s.icon} size={20} />}{s.label && <bdi>{s.label}</bdi>}</span>
            </span>
            {s.note && <small>{s.note}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}
