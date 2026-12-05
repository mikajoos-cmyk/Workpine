// Design system for all Workpine videos (lesson 3.4).
// Define it once, use it everywhere: Claude Code reads this file and sticks to it.
import { loadFont } from "@remotion/fonts";
import { Easing, staticFile } from "remotion";

// The font lives in the project (public/fonts, SIL Open Font License): works offline too
// and without access to Google Fonts. One variable font file covers all weights 400–800.
const fontFamily = "Plus Jakarta Sans";
loadFont({
  family: fontFamily,
  url: staticFile("fonts/PlusJakartaSans-latin.woff2"),
  weight: "400 800",
  unicodeRange:
    "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
});
loadFont({
  family: fontFamily,
  url: staticFile("fonts/PlusJakartaSans-latin-ext.woff2"),
  weight: "400 800",
  unicodeRange:
    "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF",
});

export const font = {
  family: fontFamily,
  // Sizes for 1920×1080; in portrait the scene scales itself
  title: 96,
  subtitle: 44,
  text: 34,
  small: 24,
};

export const colors = {
  background: "#f6f5f1",
  surface: "#ffffff",
  sunken: "#efede7",
  line: "#e4e1d9",
  ink: "#1c1b18",
  ink2: "#57534e",
  ink3: "#78716c",
  brand: "#0f766e", // Teal: the only accent
  brandLight: "#e3f1ee",
  brandLine: "#9fcfc6",
  urgent: "#c2410c", // Orange only for urgent things
  dark: {
    background: "#161513",
    surface: "#1f1e1b",
    ink: "#f2f0eb",
    ink2: "#c8c3b9",
    brand: "#2dd4bf",
  },
};

export const spacing = { xs: 8, s: 16, m: 24, l: 48, xl: 96 };
export const radius = { s: 8, m: 12, l: 20 };
export const shadow = "0 24px 64px rgba(28,27,24,.16), 0 4px 12px rgba(28,27,24,.08)";

// Motion: calm and even, no wild springs
export const motion = {
  enter: Easing.bezier(0.16, 1, 0.3, 1),
  exit: Easing.bezier(0.7, 0, 0.84, 0),
  spring: { damping: 200, mass: 0.8, stiffness: 120 },
};

export const fps = 30;
