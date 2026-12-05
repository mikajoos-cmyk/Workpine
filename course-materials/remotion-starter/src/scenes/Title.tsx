import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { LogoMark } from "../design/Logo";
import { motion, colors, font } from "../design/theme";

export type TitleProps = { title: string; subtitle?: string; chapter?: string };

// Title scene: logo, chapter line, big title. Text comes in one after another.
export const Title: React.FC<TitleProps> = ({ title, subtitle, chapter }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const portrait = height > width;
  const s = portrait ? 0.9 : 1;

  const enter = (delay: number) =>
    spring({ frame: frame - delay, fps, config: motion.spring });
  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const line = (d: number) => ({
    opacity: enter(d) * exit,
    transform: `translateY(${(1 - enter(d)) * 30}px)`,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        fontFamily: font.family,
        justifyContent: "center",
        padding: portrait ? 90 : 160,
      }}
    >
      <div style={{ ...line(0), marginBottom: 48 }}>
        <LogoMark size={96 * s} />
      </div>
      {chapter ? (
        <div
          style={{
            ...line(6),
            color: colors.brand,
            fontWeight: 700,
            fontSize: font.small * s * 1.2,
            letterSpacing: 2,
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          {chapter}
        </div>
      ) : null}
      <div
        style={{
          ...line(10),
          color: colors.ink,
          fontWeight: 800,
          fontSize: font.title * s,
          lineHeight: 1.05,
          letterSpacing: -2,
          maxWidth: 1400,
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            ...line(16),
            color: colors.ink2,
            fontWeight: 500,
            fontSize: font.subtitle * s,
            marginTop: 28,
            maxWidth: 1300,
            lineHeight: 1.3,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
