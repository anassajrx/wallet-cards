import { ImageResponse } from "next/og";
import { getCardByToken } from "../../data";

const SIZES = ["180", "192", "512"];

// Home Screen icon of a card: the business's color with its stamp emoji (or initial).
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; size: string }> }) {
  const { token, size } = await params;
  const card = await getCardByToken(token);
  if (!card || !SIZES.includes(size)) return new Response("Not found", { status: 404 });
  const p = card.program;
  const n = Number(size);
  const mark = p.stamp_icon && p.stamp_icon !== "★" ? p.stamp_icon : ([...p.business.name][0] ?? "★").toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: p.card_color, color: p.text_color, fontSize: n * 0.5, fontWeight: 700 }}>
        {mark}
      </div>
    ),
    { width: n, height: n, headers: { "Cache-Control": "public, max-age=3600" } }
  );
}
