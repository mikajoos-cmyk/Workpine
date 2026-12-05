import React from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Logo, LogoMark } from "../../design/Logo";
import { colors, font, motion, radius, shadow } from "../../design/theme";
import storyboard from "./storyboard.json";

type Language = "de" | "en";
type Text = Record<Language, string>;
type Focus = { x: number; y: number; w: number; h: number };
type Scene = { type: string; bars: number; text: Text; image?: string; focus?: Focus; focusPortrait?: Focus };

export type PromoProps = { lang: Language };

const secondsPerBar = (60 / storyboard.bpm) * storyboard.beatsPerBar;

// Length = sum of all bars. Every cut therefore lands exactly on a bar of the music (lesson 4.3)
export const promoMetadata: CalculateMetadataFunction<PromoProps> = () => {
  const bars = (storyboard.scenes as Scene[]).reduce((sum, scene) => sum + scene.bars, 0);
  return { durationInFrames: Math.round(bars * secondsPerBar * 30) };
};

// Small pulse on every beat so text and image breathe with the music
const useBeat = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const beat = (60 / storyboard.bpm) * fps;
  const phase = (frame % beat) / beat;
  return 1 + 0.025 * Math.exp(-phase * 6);
};

const Hook: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const p = spring({ frame, fps, config: motion.spring });
  return (
    <AbsoluteFill style={{ backgroundColor: colors.ink, justifyContent: "center", alignItems: "center", padding: 80 }}>
      <div
        style={{
          fontFamily: font.family,
          fontWeight: 800,
          color: "#fff",
          fontSize: portrait ? 120 : 140,
          letterSpacing: -3,
          textAlign: "center",
          lineHeight: 1,
          transform: `scale(${0.8 + 0.2 * p})`,
          opacity: p,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const LogoScene: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const p = spring({ frame, fps, config: motion.spring });
  const p2 = spring({ frame: frame - 12, fps, config: motion.spring });
  const pulse = useBeat();
  return (
    <AbsoluteFill style={{ backgroundColor: colors.background, justifyContent: "center", alignItems: "center", gap: 48, padding: 80 }}>
      <div style={{ transform: `scale(${(0.7 + 0.3 * p) * pulse})`, opacity: p }}>
        <Logo size={portrait ? 120 : 140} />
      </div>
      <div
        style={{
          fontFamily: font.family,
          fontWeight: 700,
          fontSize: portrait ? 64 : 60,
          color: colors.ink2,
          textAlign: "center",
          opacity: p2,
          transform: `translateY(${(1 - p2) * 30}px)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

// Landscape: the whole window with a gentle camera move toward the focus. Portrait: only the focusPortrait region, frame follows its aspect ratio
const ScreenScene: React.FC<{ text: string; image: string; focus: Focus; focusPortrait?: Focus; duration: number }> = ({ text, image, focus: focusLandscape, focusPortrait, duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const focus = portrait && focusPortrait ? focusPortrait : focusLandscape;
  const p = spring({ frame, fps, config: motion.spring });
  // slow camera-move zoom onto the focus region
  const k = interpolate(frame, [0, duration], [0, 1], { easing: motion.enter, extrapolateRight: "clamp" });

  // Crop: landscape the whole window. Portrait only the focus, and the frame takes the focus aspect ratio
  // (fitted into at most 960 x 1150), so no empty screenshot area is shown below short content
  const portraitW = Math.min(960, (1150 * focus.w) / focus.h);
  const cropW = portrait ? portraitW : 1500;
  const cropH = portrait ? (portraitW * focus.h) / focus.w : 844;
  const sourceW = portrait ? focus.w : 1920;
  const s0 = cropW / sourceW;
  const s = s0 * (1 + 0.04 * k);
  const cx = portrait ? focus.x + focus.w / 2 : 960 + (focus.x + focus.w / 2 - 960) * 0.3 * k;
  const cy = portrait ? focus.y + focus.h / 2 : 540 + (focus.y + focus.h / 2 - 540) * 0.3 * k;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.brandLight,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: portrait ? 70 : 44,
      }}
    >
      <div
        style={{
          fontFamily: font.family,
          fontWeight: 800,
          fontSize: portrait ? 76 : 68,
          letterSpacing: -1.5,
          color: colors.ink,
          textAlign: "center",
          maxWidth: portrait ? 900 : 1600,
          lineHeight: 1.1,
          opacity: p,
          transform: `translateY(${(1 - p) * -30}px)`,
        }}
      >
        {text}
      </div>
      <div
        style={{
          width: cropW,
          height: cropH,
          borderRadius: radius.l,
          overflow: "hidden",
          boxShadow: shadow,
          position: "relative",
          background: "#fff",
          opacity: p,
          transform: `translateY(${(1 - p) * 60}px)`,
        }}
      >
        <Img
          src={staticFile(image)}
          style={{
            position: "absolute",
            width: 1920,
            height: 1080,
            left: cropW / 2 - cx * s,
            top: cropH / 2 - cy * s,
            transform: `scale(${s})`,
            transformOrigin: "0 0",
            maxWidth: "none",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const CallToAction: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const portrait = height > width;
  const p = spring({ frame, fps, config: motion.spring });
  const pulse = useBeat();
  return (
    <AbsoluteFill style={{ backgroundColor: colors.brand, justifyContent: "center", alignItems: "center", gap: 40, padding: 80 }}>
      <div style={{ background: "#fff", borderRadius: 32, padding: 28, transform: `scale(${(0.6 + 0.4 * p) * pulse})` }}>
        <LogoMark size={portrait ? 150 : 140} />
      </div>
      <div style={{ fontFamily: font.family, fontWeight: 800, fontSize: portrait ? 84 : 88, color: "#fff", textAlign: "center", letterSpacing: -2, opacity: p }}>
        {text}
      </div>
      <div style={{ fontFamily: font.family, fontWeight: 600, fontSize: portrait ? 40 : 42, color: "#ccfbf1", opacity: p }}>
        {storyboard.link}
      </div>
    </AbsoluteFill>
  );
};

export const Promo: React.FC<PromoProps> = ({ lang }) => {
  const { fps } = useVideoConfig();
  let start = 0;
  return (
    <AbsoluteFill>
      {(storyboard.scenes as Scene[]).map((scene, i) => {
        const duration = Math.round(scene.bars * secondsPerBar * fps);
        const from = start;
        start += duration;
        const text = scene.text[lang];
        return (
          <Sequence key={i} from={from} durationInFrames={duration} name={`${i + 1} ${scene.type}`}>
            {scene.type === "hook" && <Hook text={text} />}
            {scene.type === "logo" && <LogoScene text={text} />}
            {scene.type === "screen" && scene.image && scene.focus && (
              <ScreenScene text={text} image={scene.image.replace("{lang}", lang)} focus={scene.focus} focusPortrait={scene.focusPortrait} duration={duration} />
            )}
            {scene.type === "cta" && <CallToAction text={text} />}
          </Sequence>
        );
      })}
      <Audio src={staticFile(storyboard.music)} volume={(f) => interpolate(f, [start - fps, start], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    </AbsoluteFill>
  );
};
