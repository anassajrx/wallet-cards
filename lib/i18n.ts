import { AR } from "./ar";

// French is the source language: t("Texte français") returns the Arabic from lib/ar.ts when lang = "ar".
// Placeholders: t("Bonjour {name}", { name }).
export type Lang = "fr" | "ar";
export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

export const LANG_COOKIE = "lang";
export const isLang = (v: unknown): v is Lang => v === "fr" || v === "ar";

export function tr(lang: Lang, text: string, vars?: Vars): string {
  // French: no line break before » : ! ? or after «.
  const s = lang === "ar" ? AR[text] ?? text : text.replace(/« /g, "«\u00a0").replace(/ (?=[»:!?])/g, "\u00a0");
  if (!vars) return s;
  // Arabic: isolate inserted text (names, rewards, often in French) so its words keep their order.
  const put = (v: string | number) => (lang === "ar" && typeof v === "string" ? `\u2068${v}\u2069` : String(v));
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? put(vars[k]) : m));
}

// Latin digits in both languages (usual in Morocco).
export const dateLocale = (lang: Lang) => (lang === "ar" ? "ar-MA-u-nu-latn" : "fr-MA");
