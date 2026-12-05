import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, useCurrentFrame, useVideoConfig } from "remotion";
import { motion, colors, radius, shadow } from "../design/theme";

// A region of the recording in pixels of the original recording (1920×1080), with a time window in seconds
export type Region = { from: number; to: number; x: number; y: number; w: number; h: number };

export type ScreenRecordingProps = {
  src: string;
  zooms?: Region[];
  highlights?: Region[];
  sourceWidth?: number;
  sourceHeight?: number;
  inset?: number; // distance to the edge; 0 = edge to edge
  startFrom?: number;
};

const TRANSITION = 0.6; // seconds for zooming in or out
const MAX_ZOOM = 2.2;

// Computes scale and translation for the current point in time
export const zoomState = (t: number, zooms: Region[], W: number, H: number) => {
  for (const z of zooms) {
    if (t < z.from - TRANSITION || t > z.to + TRANSITION) continue;
    const zoomIn = interpolate(t, [z.from - TRANSITION, z.from], [0, 1], {
      easing: motion.enter,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const zoomOut = interpolate(t, [z.to, z.to + TRANSITION], [1, 0], {
      easing: motion.enter,
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const p = Math.min(zoomIn, zoomOut);
    const target = Math.min(MAX_ZOOM, W / z.w, H / z.h);
    const s = 1 + (target - 1) * p;
    // The center of the region should move to the center of the frame, without pushing past the edge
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

export const ScreenRecording: React.FC<ScreenRecordingProps> = ({
  src,
  zooms = [],
  highlights = [],
  sourceWidth = 1920,
  sourceHeight = 1080,
  inset = 40,
  startFrom,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;

  const innerW = width - inset * 2;
  const innerH = Math.round((innerW * sourceHeight) / sourceWidth);
  const k = innerW / sourceWidth; // source → stage
  const { s, tx, ty } = zoomState(t, zooms, sourceWidth, sourceHeight);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.sunken, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: innerW,
          height: innerH,
          borderRadius: inset ? radius.l : 0,
          overflow: "hidden",
          boxShadow: inset ? shadow : "none",
          position: "relative",
          background: colors.surface,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: sourceWidth,
            height: sourceHeight,
            transformOrigin: "0 0",
            transform: `scale(${k}) translate(${sourceWidth / 2}px, ${sourceHeight / 2}px) translate(${tx}px, ${ty}px) scale(${s}) translate(${-sourceWidth / 2}px, ${-sourceHeight / 2}px)`,
          }}
        >
          <OffthreadVideo src={src} startFrom={startFrom} style={{ width: sourceWidth, height: sourceHeight }} />
          {highlights.map((h, i) => {
            const o = interpolate(t, [h.from - 0.25, h.from, h.to, h.to + 0.25], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            if (o <= 0) return null;
            const pulse = 1 + 0.04 * Math.sin((t - h.from) * 5);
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
                  border: `4px solid ${colors.brand}`,
                  boxShadow: `0 0 0 8px ${colors.brandLight}`,
                  opacity: o,
                  transform: `scale(${pulse})`,
                }}
              />
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
