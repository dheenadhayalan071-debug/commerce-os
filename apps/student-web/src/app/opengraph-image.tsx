import { ImageResponse } from "next/og";

export const alt = "ArthaClass — CBSE Class XII Commerce workspace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#faf7f0",
          padding: "64px 72px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#0b5d46",
              color: "#faf7f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 600,
            }}
          >
            A
          </div>
          <div style={{ fontSize: 30, color: "#13211b", letterSpacing: -0.4 }}>ArthaClass</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 68, lineHeight: 1.08, color: "#13211b", letterSpacing: -1.6, maxWidth: 940 }}>
            CBSE Class XII Commerce, engineered for 95%+
          </div>
          <div style={{ fontSize: 26, color: "#5f6b64", maxWidth: 900 }}>
            9 subjects · 90 chapters · board-pattern mocks · spaced repetition · an AI tutor on 2026–27 marking schemes
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22, color: "#0b5d46" }}>
          <div style={{ width: 46, height: 4, background: "#0b5d46", borderRadius: 2 }} />
          Session 2026–27
        </div>
      </div>
    ),
    size
  );
}
