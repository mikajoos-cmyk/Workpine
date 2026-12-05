import React from "react";
import { colors, font } from "./theme";

// Workpine logo: stylized pine tree, as in the demo app
export const LogoMark: React.FC<{ size?: number; dark?: boolean }> = ({ size = 64, dark }) => {
  const brand = dark ? colors.dark.brand : colors.brand;
  const inner = dark ? "#062a26" : "#ffffff";
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <rect width="26" height="26" rx="7" fill={brand} />
      <path d="M13 4.5 18 11h-2.6l3.6 5h-2.8l3.3 4.5H6.5L9.8 16H7l3.6-5H8z" fill={inner} />
      <rect x="12" y="20" width="2" height="2.6" rx=".6" fill={inner} />
    </svg>
  );
};

export const Logo: React.FC<{ size?: number; dark?: boolean }> = ({ size = 64, dark }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.3 }}>
    <LogoMark size={size} dark={dark} />
    <span
      style={{
        fontFamily: font.family,
        fontWeight: 700,
        fontSize: size * 0.62,
        letterSpacing: -0.5,
        color: dark ? colors.dark.ink : colors.ink,
      }}
    >
      Workpine
    </span>
  </div>
);
