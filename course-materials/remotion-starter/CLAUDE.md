# Workpine Videos – Rules for Claude Code

This project creates videos with Remotion 4.0.548 (React). Before every change, read this file and `src/design/theme.ts`.

## Design system (mandatory)
- Font: only `font.family` (Plus Jakarta Sans, lives in `public/fonts`). Do not load any other fonts.
- Colors: only from `colors`. Teal (`colors.brand`) is the only accent, orange (`colors.urgent`) only for urgent things.
- No gradients, no purple, no glow effects, no emojis on screen.
- Spacing from `spacing`, corners from `radius`. Leave generous white space.
- Motion: `motion.enter` or `spring` with `motion.spring`. Calm, no wobbling, nothing overshoots.

## Technique
- Animate only with `useCurrentFrame()`, `interpolate` and `spring`. No CSS animations, no `setTimeout`.
- Images with `<Img>`, videos with `<OffthreadVideo>`, audio with `<Audio>`, files always via `staticFile()`.
- Calculate the length from data (`calculateMetadata`), do not estimate it by hand.
- Reuse templates: `src/scenes/` (Title, ScreenRecording with zoom, Captions, EndCard).
- After every change: `npx tsc` must pass without errors.

## Projects
- `src/projects/promo/` – 30-second promo, storyboard in `storyboard.json` (scenes in bars, 120 BPM).
- `src/projects/help-video/` – one help video from `public/help/<id>/<lang>/data.json`, created by `../pipeline/video.mjs`.

## Rendering
- Preview: `npm run dev` (Remotion Studio)
- Promo: `npm run promo`
- Help video: `node ../pipeline/video.mjs ../projects/invite-team.json --lang en`
- Series: `node ../pipeline/series.mjs`
