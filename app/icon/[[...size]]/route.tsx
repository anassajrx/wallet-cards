import { ImageResponse } from "next/og";

// App icon at /icon, /icon/180, /icon/192, /icon/512: two filled stamps and one empty.
export async function GET(_req: Request, { params }: { params: Promise<{ size?: string[] }> }) {
  const s = Number((await params).size?.[0] ?? 512);
  const n = [180, 192, 512].includes(s) ? s : 512;
  const dot = n * 0.2;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: n * 0.05, background: "#5196fe" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: dot, height: dot, borderRadius: n, background: i < 2 ? "#ffffff" : "transparent", border: `${Math.round(n * 0.015)}px solid #ffffff` }} />
        ))}
      </div>
    ),
    { width: n, height: n, headers: { "Cache-Control": "public, max-age=86400" } }
  );
}
