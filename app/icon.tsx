import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

// Simple app icon: two filled stamps and one empty (no font download needed).
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        gap: 30, background: "#1c1917", borderRadius: 0 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 120, height: 120, borderRadius: 999,
            background: i < 2 ? "#fb923c" : "transparent", border: "6px solid #fb923c" }} />
        ))}
      </div>
    ),
    size
  );
}
