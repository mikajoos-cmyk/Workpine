import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Logo } from "../design/Logo";
import { bewegung, farben, schrift } from "../design/theme";

export type AbspannProps = { zeile: string; link?: string };

// Abspann: Logo, eine Zeile, optional ein Link. Bewusst schlicht.
export const Abspann: React.FC<AbspannProps> = ({ zeile, link }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const hoch = height > width;
  const p = spring({ frame, fps, config: bewegung.feder });
  const p2 = spring({ frame: frame - 8, fps, config: bewegung.feder });
  return (
    <AbsoluteFill
      style={{
        backgroundColor: farben.marke,
        fontFamily: schrift.familie,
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
        <Logo groesse={hoch ? 84 : 96} />
      </div>
      <div
        style={{
          opacity: p2,
          transform: `translateY(${(1 - p2) * 20}px)`,
          color: "#fff",
          fontWeight: 700,
          fontSize: hoch ? 58 : 64,
          lineHeight: 1.15,
          maxWidth: 1400,
        }}
      >
        {zeile}
      </div>
      {link ? (
        <div style={{ opacity: p2, color: "#ccfbf1", fontWeight: 600, fontSize: hoch ? 34 : 38 }}>{link}</div>
      ) : null}
    </AbsoluteFill>
  );
};
