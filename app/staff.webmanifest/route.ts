import { tr, isLang } from "@/lib/i18n";

// Home Screen app for the business (staff area).
export function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("l");
  const lang = isLang(l) ? l : "fr";
  return Response.json(
    {
      id: "/staff",
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      name: tr(lang, "Espace commerçant"),
      short_name: tr(lang, "Commerçant"),
      start_url: `/staff?l0=${lang}`,
      scope: "/staff",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } }
  );
}
