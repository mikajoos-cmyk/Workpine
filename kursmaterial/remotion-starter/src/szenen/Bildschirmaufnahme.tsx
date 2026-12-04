import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, useCurrentFrame, useVideoConfig } from "remotion";
import { bewegung, farben, radius, schatten } from "../design/theme";

// Ein Bereich der Aufnahme in Pixeln der Originalaufnahme (1920×1080), mit Zeitfenster in Sekunden
export type Bereich = { von: number; bis: number; x: number; y: number; w: number; h: number };

export type BildschirmaufnahmeProps = {
  src: string;
  zooms?: Bereich[];
  hervorhebungen?: Bereich[];
  quelleBreite?: number;
  quelleHoehe?: number;
  rahmen?: number; // Abstand zum Rand; 0 = randlos
  startFrom?: number;
};

const UEBERGANG = 0.6; // Sekunden für Zoom rein bzw. raus
const MAX_ZOOM = 2.2;

// Berechnet Maßstab und Verschiebung für den aktuellen Zeitpunkt
export const zoomZustand = (t: number, zooms: Bereich[], W: number, H: number) => {
  for (const z of zooms) {
    if (t < z.von - UEBERGANG || t > z.bis + UEBERGANG) continue;
    const rein = interpolate(t, [z.von - UEBERGANG, z.von], [0, 1], {
      easing: bewegung.rein,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const raus = interpolate(t, [z.bis, z.bis + UEBERGANG], [1, 0], {
      easing: bewegung.rein,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const p = Math.min(rein, raus);
    const ziel = Math.min(MAX_ZOOM, W / z.w, H / z.h);
    const s = 1 + (ziel - 1) * p;
    // Mittelpunkt des Bereichs soll in die Bildmitte, ohne über den Rand hinauszuschieben
    const cx = z.x + z.w / 2;
    const cy = z.y + z.h / 2;
    const maxX = (W * s - W) / 2;
    const maxY = (H * s - H) / 2;
    const tx = Math.max(-maxX, Math.min(maxX, (W / 2 - cx) * s));
    const ty = Math.max(-maxY, Math.min(maxY, (H / 2 - cy) * s));
    return { s, tx: tx * p, ty: ty * p };
  }
  return { s: 1, tx: 0, ty: 0 };
};

export const Bildschirmaufnahme: React.FC<BildschirmaufnahmeProps> = ({
  src,
  zooms = [],
  hervorhebungen = [],
  quelleBreite = 1920,
  quelleHoehe = 1080,
  rahmen = 40,
  startFrom,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;

  const innenB = width - rahmen * 2;
  const innenH = Math.round((innenB * quelleHoehe) / quelleBreite);
  const k = innenB / quelleBreite; // Quelle → Bühne
  const { s, tx, ty } = zoomZustand(t, zooms, quelleBreite, quelleHoehe);

  return (
    <AbsoluteFill style={{ backgroundColor: farben.vertieft, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: innenB,
          height: innenH,
          borderRadius: rahmen ? radius.l : 0,
          overflow: "hidden",
          boxShadow: rahmen ? schatten : "none",
          position: "relative",
          background: farben.flaeche,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: quelleBreite,
            height: quelleHoehe,
            transformOrigin: "0 0",
            transform: `scale(${k}) translate(${quelleBreite / 2}px, ${quelleHoehe / 2}px) translate(${tx}px, ${ty}px) scale(${s}) translate(${-quelleBreite / 2}px, ${-quelleHoehe / 2}px)`,
          }}
        >
          <OffthreadVideo src={src} startFrom={startFrom} style={{ width: quelleBreite, height: quelleHoehe }} />
          {hervorhebungen.map((h, i) => {
            const o = interpolate(t, [h.von - 0.25, h.von, h.bis, h.bis + 0.25], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            if (o <= 0) return null;
            const puls = 1 + 0.04 * Math.sin((t - h.von) * 5);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: h.x - 8,
                  top: h.y - 8,
                  width: h.w + 16,
                  height: h.h + 16,
                  borderRadius: 14,
                  border: `4px solid ${farben.marke}`,
                  boxShadow: `0 0 0 8px ${farben.markeHell}`,
                  opacity: o,
                  transform: `scale(${puls})`,
                }}
              />
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
