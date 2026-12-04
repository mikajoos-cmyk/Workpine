import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { farben, schrift } from "../design/theme";

// Lektion 3.2: dieselbe Karte, einmal mit interpolate, einmal mit spring
export const Bewegung: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // interpolate: Frame 0 bis 30 wird zu 0 bis 1, gleichmäßig
  const linear = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });
  // spring: physikalische Feder, läuft natürlich aus
  const feder = spring({ frame, fps, config: { damping: 12 } });

  const karte = (p: number, titel: string) => (
    <div
      style={{
        width: 620,
        height: 360,
        borderRadius: 24,
        background: farben.flaeche,
        boxShadow: "0 20px 50px rgba(0,0,0,.12)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: 16,
        transform: `translateY(${(1 - p) * 300}px)`,
        opacity: Math.min(1, p * 1.5),
      }}
    >
      <div style={{ fontSize: 56, fontWeight: 800, color: farben.marke }}>{titel}</div>
      <div style={{ fontSize: 30, color: farben.tinte2 }}>Frame {frame}</div>
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: farben.hintergrund,
        fontFamily: schrift.familie,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 120,
      }}
    >
      {karte(linear, "interpolate")}
      {karte(feder, "spring")}
    </AbsoluteFill>
  );
};
