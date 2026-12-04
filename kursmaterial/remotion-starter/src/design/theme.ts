// Design-System für alle Workpine-Videos (Lektion 3.4).
// Einmal festlegen, überall benutzen: Claude Code liest diese Datei und hält sich daran.
import { loadFont } from "@remotion/fonts";
import { Easing, staticFile } from "remotion";

// Schrift liegt im Projekt (public/fonts, SIL Open Font License): funktioniert auch offline
// und ohne Zugriff auf Google Fonts. Eine variable Schriftdatei deckt alle Stärken 400–800 ab.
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

export const schrift = {
  familie: fontFamily,
  // Größen für 1920×1080; im Hochformat skaliert die Szene selbst
  titel: 96,
  untertitel: 44,
  text: 34,
  klein: 24,
};

export const farben = {
  hintergrund: "#f6f5f1",
  flaeche: "#ffffff",
  vertieft: "#efede7",
  linie: "#e4e1d9",
  tinte: "#1c1b18",
  tinte2: "#57534e",
  tinte3: "#78716c",
  marke: "#0f766e", // Teal: einziger Akzent
  markeHell: "#e3f1ee",
  markeLinie: "#9fcfc6",
  dringend: "#c2410c", // Orange nur für Dringliches
  dunkel: {
    hintergrund: "#161513",
    flaeche: "#1f1e1b",
    tinte: "#f2f0eb",
    tinte2: "#c8c3b9",
    marke: "#2dd4bf",
  },
};

export const abstand = { xs: 8, s: 16, m: 24, l: 48, xl: 96 };
export const radius = { s: 8, m: 12, l: 20 };
export const schatten = "0 24px 64px rgba(28,27,24,.16), 0 4px 12px rgba(28,27,24,.08)";

// Bewegung: ruhig und gleichmäßig, keine wilden Federn
export const bewegung = {
  rein: Easing.bezier(0.16, 1, 0.3, 1),
  raus: Easing.bezier(0.7, 0, 0.84, 0),
  feder: { damping: 200, mass: 0.8, stiffness: 120 },
};

export const fps = 30;
