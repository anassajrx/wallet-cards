import { isLang } from "@/lib/i18n";
import { getCardByToken } from "../data";

// Per-card manifest: "Add to Home Screen" opens straight on this customer's card.
// ?l=<lang>: browsers fetch manifests without cookies, so the page passes the language.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) return new Response("Not found", { status: 404 });
  const p = card.program;
  const l = new URL(req.url).searchParams.get("l");
  const lang = isLang(l) ? l : "fr";
  const icon = `/c/${token}/icon`;
  return Response.json(
    {
      id: `/c/${token}`,
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      name: `${p.business.name} – ${p.name}`,
      short_name: p.business.name.slice(0, 12),
      start_url: `/c/${token}?l0=${lang}`,
      scope: `/c/${token}`,
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        { src: `${icon}/192`, sizes: "192x192", type: "image/png", purpose: "any" },
        { src: `${icon}/512`, sizes: "512x512", type: "image/png", purpose: "any" },
        { src: `${icon}/512`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } }
  );
}
