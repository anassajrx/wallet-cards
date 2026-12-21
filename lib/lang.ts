import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { isLang, LANG_COOKIE, tr, type Lang, type T } from "./i18n";

// Cookie choice first, then the phone's language, then French.
export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(c)) return c;
  return /^ar\b/i.test((await headers()).get("accept-language") ?? "") ? "ar" : "fr";
});

export async function getT(): Promise<{ lang: Lang; t: T }> {
  const lang = await getLang();
  return { lang, t: (s, v) => tr(lang, s, v) };
}
