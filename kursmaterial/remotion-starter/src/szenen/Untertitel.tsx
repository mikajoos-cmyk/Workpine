import React, { useMemo } from "react";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { schrift } from "../design/theme";

// Wortzeiten aus pipeline/wortzeiten.py: [{ wort, start, ende }] in Sekunden
export type Wort = { wort: string; start: number; ende: number };

export const wortzeitenZuCaptions = (woerter: Wort[], versatzS = 0): Caption[] =>
  woerter.map((w) => ({
    text: " " + w.wort.trim(),
    startMs: Math.round((w.start + versatzS) * 1000),
    endMs: Math.round((w.ende + versatzS) * 1000),
    timestampMs: Math.round(((w.start + w.ende) / 2 + versatzS) * 1000),
    confidence: null,
  }));

// Untertitel: immer ein paar Wörter, das gesprochene Wort ist hervorgehoben
export const Untertitel: React.FC<{ captions: Caption[]; unten?: number }> = ({ captions, unten = 70 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const hoch = height > width;
  const { pages } = useMemo(
    () => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 1400 }),
    [captions],
  );
  const ms = (frame / fps) * 1000;
  const seite = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs);
  if (!seite) return null;

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: unten }}>
      <div
        style={{
          fontFamily: schrift.familie,
          fontWeight: 700,
          fontSize: hoch ? 54 : 44,
          lineHeight: 1.25,
          color: "#fff",
          background: "rgba(28,27,24,.82)",
          padding: "14px 28px",
          borderRadius: 16,
          maxWidth: hoch ? "86%" : "70%",
          textAlign: "center",
          whiteSpace: "pre-wrap",
        }}
      >
        {seite.tokens.map((t, i) => {
          const aktiv = ms >= t.fromMs && ms < t.toMs;
          return (
            <span key={i} style={{ color: aktiv ? "#5eead4" : "#fff" }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
