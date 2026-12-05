import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, font } from "../design/theme";

// Lesson 3.2: the same card, once with interpolate, once with spring
export const Motion: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // interpolate: frames 0 to 30 become 0 to 1, evenly
  const linear = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });
  // spring: physical spring, settles naturally
  const springValue = spring({ frame, fps, config: { damping: 12 } });

  const card = (p: number, title: string) => (
    <div
      style={{
        width: 620,
        height: 360,
        borderRadius: 24,
        background: colors.surface,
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
      <div style={{ fontSize: 56, fontWeight: 800, color: colors.brand }}>{title}</div>
      <div style={{ fontSize: 30, color: colors.ink2 }}>Frame {frame}</div>
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        fontFamily: font.family,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 120,
      }}
    >
      {card(linear, "interpolate")}
      {card(springValue, "spring")}
    </AbsoluteFill>
  );
};
