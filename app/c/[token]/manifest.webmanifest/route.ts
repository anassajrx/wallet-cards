import { getCardByToken } from "../data";

// Per-card manifest: "Add to Home Screen" opens straight on this customer's card.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const card = await getCardByToken(token);
  if (!card) return new Response("Not found", { status: 404 });
  const p = card.program;
  return Response.json(
    {
      name: `${p.business.name} – ${p.name}`,
      short_name: p.business.name.slice(0, 12),
      start_url: `/c/${token}`,
      scope: `/c/${token}`,
      display: "standalone",
      background_color: "#f6f3ee",
      theme_color: p.card_color,
      icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } }
  );
}
