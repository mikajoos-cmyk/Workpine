import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Logo } from "../design/Logo";
import { motion, colors, font } from "../design/theme";

export type EndCardProps = { line: string; link?: string };

// End card: logo, one line, optionally a link. Deliberately plain.
export const EndCard: React.FC<EndCardProps> = ({ line, link }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const p = spring({ frame, fps, config: motion.spring });
  const p2 = spring({ frame: frame - 8, fps, config: motion.spring });
  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.brand,
        fontFamily: font.family,
        alignItems: "center",
        justifyContent: "center",
        gap: 36,
        textAlign: "center",
        padding: 80,
      }}
    >
      <div
        style={{
          opacity: p,
          transform: `scale(${0.9 + 0.1 * p})`,
          background: "#fff",
          padding: "24px 40px",
          borderRadius: 24,
        }}
      >
        <Logo size={portrait ? 84 : 96} />
      </div>
      <div
        style={{
          opacity: p2,
          transform: `translateY(${(1 - p2) * 20}px)`,
          color: "#fff",
          fontWeight: 700,
          fontSize: portrait ? 58 : 64,
          lineHeight: 1.15,
          maxWidth: 1400,
        }}
      >
        {line}
      </div>
      {link ? (
        <div style={{ opacity: p2, color: "#ccfbf1", fontWeight: 600, fontSize: portrait ? 34 : 38 }}>{link}</div>
      ) : null}
    </AbsoluteFill>
  );
};
