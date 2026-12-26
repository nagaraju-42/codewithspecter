import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 8,
          background: "#09090B",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <div style={{ width: 6, height: 8, borderRadius: 4, background: "#FF6000" }} />
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <div style={{ width: 8, height: 6, borderRadius: 4, background: "#6C47FF" }} />
            <div style={{ width: 8, height: 6, borderRadius: 4, background: "#FAFAFA" }} />
          </div>
          <div style={{ width: 6, height: 8, borderRadius: 4, background: "#A855F7" }} />
        </div>
      </div>
    ),
    { ...size }
  );
}
