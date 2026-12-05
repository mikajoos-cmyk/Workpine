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
import { Logo, LogoZeichen } from "../../design/Logo";
import { bewegung, farben, radius, schatten, schrift } from "../../design/theme";
import storyboard from "./storyboard.json";

type Sprache = "de" | "en";
type Text = Record<Sprache, string>;
type Fokus = { x: number; y: number; w: number; h: number };
type Szene = { typ: string; takte: number; text: Text; bild?: string; fokus?: Fokus; fokusHoch?: Fokus };

export type PromoProps = { lang: Sprache };

const sekundenProTakt = (60 / storyboard.bpm) * storyboard.beatsProTakt;

// Länge = Summe aller Takte. Jeder Schnitt liegt damit genau auf einem Takt der Musik (Lektion 4.3)
export const promoMetadaten: CalculateMetadataFunction<PromoProps> = () => {
  const takte = (storyboard.szenen as Szene[]).reduce((s, z) => s + z.takte, 0);
  return { durationInFrames: Math.round(takte * sekundenProTakt * 30) };
};

// Kleiner Impuls auf jedem Schlag, damit Text und Bild mit der Musik atmen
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
  const hoch = height > width;
  const p = spring({ frame, fps, config: bewegung.feder });
  return (
    <AbsoluteFill style={{ backgroundColor: farben.tinte, justifyContent: "center", alignItems: "center", padding: 80 }}>
      <div
        style={{
          fontFamily: schrift.familie,
          fontWeight: 800,
          color: "#fff",
          fontSize: hoch ? 120 : 140,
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

const LogoSzene: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const hoch = height > width;
  const p = spring({ frame, fps, config: bewegung.feder });
  const p2 = spring({ frame: frame - 12, fps, config: bewegung.feder });
  const puls = useBeat();
  return (
    <AbsoluteFill style={{ backgroundColor: farben.hintergrund, justifyContent: "center", alignItems: "center", gap: 48, padding: 80 }}>
      <div style={{ transform: `scale(${(0.7 + 0.3 * p) * puls})`, opacity: p }}>
        <Logo groesse={hoch ? 120 : 140} />
      </div>
      <div
        style={{
          fontFamily: schrift.familie,
          fontWeight: 700,
          fontSize: hoch ? 64 : 60,
          color: farben.tinte2,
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

// Quer: das ganze Fenster mit leichter Kamerafahrt zum Fokus. Hoch: nur der Bereich fokusHoch, der Rahmen übernimmt dessen Seitenverhältnis
const Bildschirm: React.FC<{ text: string; bild: string; fokus: Fokus; fokusHoch?: Fokus; dauer: number }> = ({ text, bild, fokus: fokusQuer, fokusHoch, dauer }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const hoch = height > width;
  const fokus = hoch && fokusHoch ? fokusHoch : fokusQuer;
  const p = spring({ frame, fps, config: bewegung.feder });
  // langsamer Kamerafahrt-Zoom auf den Fokusbereich
  const k = interpolate(frame, [0, dauer], [0, 1], { easing: bewegung.rein, extrapolateRight: "clamp" });

  // Bildausschnitt: quer das ganze Fenster, hoch nur der Fokus
  // Hoch: Der Rahmen übernimmt das Seitenverhältnis von fokusHoch (höchstens 960 × 1150), damit unter flachen Inhalten kein Leerraum bleibt
  const hochB = Math.min(960, (1150 * fokus.w) / fokus.h);
  const ausschnittB = hoch ? hochB : 1500;
  const ausschnittH = hoch ? (hochB * fokus.h) / fokus.w : 844;
  const quelleB = hoch ? fokus.w : 1920;
  const s0 = ausschnittB / quelleB;
  const s = s0 * (1 + 0.04 * k);
  const cx = hoch ? fokus.x + fokus.w / 2 : 960 + (fokus.x + fokus.w / 2 - 960) * 0.3 * k;
  const cy = hoch ? fokus.y + fokus.h / 2 : 540 + (fokus.y + fokus.h / 2 - 540) * 0.3 * k;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: farben.markeHell,
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: hoch ? 70 : 44,
      }}
    >
      <div
        style={{
          fontFamily: schrift.familie,
          fontWeight: 800,
          fontSize: hoch ? 76 : 68,
          letterSpacing: -1.5,
          color: farben.tinte,
          textAlign: "center",
          maxWidth: hoch ? 900 : 1600,
          lineHeight: 1.1,
          opacity: p,
          transform: `translateY(${(1 - p) * -30}px)`,
        }}
      >
        {text}
      </div>
      <div
        style={{
          width: ausschnittB,
          height: ausschnittH,
          borderRadius: radius.l,
          overflow: "hidden",
          boxShadow: schatten,
          position: "relative",
          background: "#fff",
          opacity: p,
          transform: `translateY(${(1 - p) * 60}px)`,
        }}
      >
        <Img
          src={staticFile(bild)}
          style={{
            position: "absolute",
            width: 1920,
            height: 1080,
            left: ausschnittB / 2 - cx * s,
            top: ausschnittH / 2 - cy * s,
            transform: `scale(${s})`,
            transformOrigin: "0 0",
            maxWidth: "none",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const Aufruf: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const hoch = height > width;
  const p = spring({ frame, fps, config: bewegung.feder });
  const puls = useBeat();
  return (
    <AbsoluteFill style={{ backgroundColor: farben.marke, justifyContent: "center", alignItems: "center", gap: 40, padding: 80 }}>
      <div style={{ background: "#fff", borderRadius: 32, padding: 28, transform: `scale(${(0.6 + 0.4 * p) * puls})` }}>
        <LogoZeichen groesse={hoch ? 150 : 140} />
      </div>
      <div style={{ fontFamily: schrift.familie, fontWeight: 800, fontSize: hoch ? 84 : 88, color: "#fff", textAlign: "center", letterSpacing: -2, opacity: p }}>
        {text}
      </div>
      <div style={{ fontFamily: schrift.familie, fontWeight: 600, fontSize: hoch ? 40 : 42, color: "#ccfbf1", opacity: p }}>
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
      {(storyboard.szenen as Szene[]).map((szene, i) => {
        const dauer = Math.round(szene.takte * sekundenProTakt * fps);
        const from = start;
        start += dauer;
        const text = szene.text[lang];
        return (
          <Sequence key={i} from={from} durationInFrames={dauer} name={`${i + 1} ${szene.typ}`}>
            {szene.typ === "hook" && <Hook text={text} />}
            {szene.typ === "logo" && <LogoSzene text={text} />}
            {szene.typ === "screen" && szene.bild && szene.fokus && (
              <Bildschirm text={text} bild={szene.bild.replace("{lang}", lang)} fokus={szene.fokus} fokusHoch={szene.fokusHoch} dauer={dauer} />
            )}
            {szene.typ === "cta" && <Aufruf text={text} />}
          </Sequence>
        );
      })}
      <Audio src={staticFile(storyboard.musik)} volume={(f) => interpolate(f, [start - fps, start], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    </AbsoluteFill>
  );
};
