import React, { useMemo } from "react";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { font } from "../design/theme";

// Word timings from pipeline/word_timings.py: [{ word, start, end }] in seconds
export type Word = { word: string; start: number; end: number };

export const wordsToCaptions = (words: Word[], offsetS = 0): Caption[] =>
  words.map((w) => ({
    text: " " + w.word.trim(),
    startMs: Math.round((w.start + offsetS) * 1000),
    endMs: Math.round((w.end + offsetS) * 1000),
    timestampMs: Math.round(((w.start + w.end) / 2 + offsetS) * 1000),
    confidence: null,
  }));

// Captions: always a few words, the spoken word is highlighted
export const Captions: React.FC<{ captions: Caption[]; bottom?: number }> = ({ captions, bottom = 70 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const { pages } = useMemo(
    () => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 1400 }),
    [captions],
  );
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs);
  if (!page) return null;

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom }}>
      <div
        style={{
          fontFamily: font.family,
          fontWeight: 700,
          fontSize: portrait ? 54 : 44,
          lineHeight: 1.25,
          color: "#fff",
          background: "rgba(28,27,24,.82)",
          padding: "14px 28px",
          borderRadius: 16,
          maxWidth: portrait ? "86%" : "70%",
          textAlign: "center",
          whiteSpace: "pre-wrap",
        }}
      >
        {page.tokens.map((t, i) => {
          const active = ms >= t.fromMs && ms < t.toMs;
          return (
            <span key={i} style={{ color: active ? "#5eead4" : "#fff" }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
