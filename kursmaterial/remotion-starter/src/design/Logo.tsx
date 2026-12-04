import React from "react";
import { farben, schrift } from "./theme";

// Workpine-Logo: stilisierte Kiefer, wie in der Demo-App
export const LogoZeichen: React.FC<{ groesse?: number; dunkel?: boolean }> = ({ groesse = 64, dunkel }) => {
  const marke = dunkel ? farben.dunkel.marke : farben.marke;
  const innen = dunkel ? "#062a26" : "#ffffff";
  return (
    <svg width={groesse} height={groesse} viewBox="0 0 26 26" aria-hidden>
      <rect width="26" height="26" rx="7" fill={marke} />
      <path d="M13 4.5 18 11h-2.6l3.6 5h-2.8l3.3 4.5H6.5L9.8 16H7l3.6-5H8z" fill={innen} />
      <rect x="12" y="20" width="2" height="2.6" rx=".6" fill={innen} />
    </svg>
  );
};

export const Logo: React.FC<{ groesse?: number; dunkel?: boolean }> = ({ groesse = 64, dunkel }) => (
  <div style={{ display: "flex", alignItems: "center", gap: groesse * 0.3 }}>
    <LogoZeichen groesse={groesse} dunkel={dunkel} />
    <span
      style={{
        fontFamily: schrift.familie,
        fontWeight: 700,
        fontSize: groesse * 0.62,
        letterSpacing: -0.5,
        color: dunkel ? farben.dunkel.tinte : farben.tinte,
      }}
    >
      Workpine
    </span>
  </div>
);
