import { ImageResponse } from "next/og";

export const alt = "CodeWithSpecter — Java Series, DSA Sheets & SQL Vault by Nagaraju (@HeyNagaraju)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "linear-gradient(135deg, #09090B 0%, #13131A 60%, #1B1230 100%)",
          color: "#FFFFFF",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "#18181F",
              border: "1px solid #2D2D3A",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FF6000",
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            S
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-0.02em" }}>
            CodeWithSpecter
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 56,
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
            }}
          >
            Java Series, DSA Sheets &amp; SQL Vault
          </div>
          <div style={{ fontSize: 26, color: "#A1A1AA", lineHeight: 1.4 }}>
            By Nagaraju (@HeyNagaraju) · Striver A2Z · Love Babbar · Shradha · 20 DSA Patterns · Package Wise DSA
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 20,
            color: "#D4D4D8",
            borderTop: "1px solid #27272A",
            paddingTop: 24,
          }}
        >
          <span>codewithspecter.vercel.app</span>
          <span style={{ color: "#FF6000", fontWeight: 700 }}>
            Free 24/7 Practice Workspace
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
