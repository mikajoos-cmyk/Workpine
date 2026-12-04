import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { LogoZeichen } from "../design/Logo";
import { bewegung, farben, schrift } from "../design/theme";

export type TitelProps = { titel: string; untertitel?: string; kapitel?: string };

// Titelszene: Logo, Kapitel-Zeile, großer Titel. Text kommt nacheinander herein.
export const Titel: React.FC<TitelProps> = ({ titel, untertitel, kapitel }) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const hoch = height > width;
  const s = hoch ? 0.9 : 1;

  const rein = (verzoegerung: number) =>
    spring({ frame: frame - verzoegerung, fps, config: bewegung.feder });
  const raus = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const zeile = (v: number) => ({
    opacity: rein(v) * raus,
    transform: `translateY(${(1 - rein(v)) * 30}px)`,
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: farben.hintergrund,
        fontFamily: schrift.familie,
        justifyContent: "center",
        padding: hoch ? 90 : 160,
      }}
    >
      <div style={{ ...zeile(0), marginBottom: 48 }}>
        <LogoZeichen groesse={96 * s} />
      </div>
      {kapitel ? (
        <div
          style={{
            ...zeile(6),
            color: farben.marke,
            fontWeight: 700,
            fontSize: schrift.klein * s * 1.2,
            letterSpacing: 2,
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          {kapitel}
        </div>
      ) : null}
      <div
        style={{
          ...zeile(10),
          color: farben.tinte,
          fontWeight: 800,
          fontSize: schrift.titel * s,
          lineHeight: 1.05,
          letterSpacing: -2,
          maxWidth: 1400,
        }}
      >
        {titel}
      </div>
      {untertitel ? (
        <div
          style={{
            ...zeile(16),
            color: farben.tinte2,
            fontWeight: 500,
            fontSize: schrift.untertitel * s,
            marginTop: 28,
            maxWidth: 1300,
            lineHeight: 1.3,
          }}
        >
          {untertitel}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
