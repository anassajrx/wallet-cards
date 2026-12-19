import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Simple app icon: two filled stamps and one empty (no font download needed).
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        gap: 11, background: "#1c1917", borderRadius: 36 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 44, height: 44, borderRadius: 999,
            background: i < 2 ? "#fb923c" : "transparent", border: "3px solid #fb923c" }} />
        ))}
      </div>
    ),
    size
  );
}
