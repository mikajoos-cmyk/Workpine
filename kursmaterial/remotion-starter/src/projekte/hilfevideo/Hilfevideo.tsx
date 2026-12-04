import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, staticFile, useVideoConfig } from "remotion";
import { Abspann } from "../../szenen/Abspann";
import { Bildschirmaufnahme, type Bereich } from "../../szenen/Bildschirmaufnahme";
import { Titel } from "../../szenen/Titel";
import { Untertitel, wortzeitenZuCaptions, type Wort } from "../../szenen/Untertitel";

// Alles, was die Pipeline für ein Hilfevideo erzeugt (public/hilfe/<id>/<lang>/daten.json)
export type HilfeDaten = {
  titel: string;
  untertitel?: string;
  kapitel?: string;
  abspann: string;
  link?: string;
  dauerTon: number;
  woerter: Wort[];
  zooms: Bereich[];
  hervorhebungen: Bereich[];
};

export type HilfevideoProps = {
  id: string;
  lang: "de" | "en";
  untertitelAn: boolean;
  daten?: HilfeDaten;
};

export const INTRO_S = 2.5;
export const OUTRO_S = 3.5;

// Die Tonlänge bestimmt die Videolänge (Lektion 5.4)
export const hilfevideoMetadaten: CalculateMetadataFunction<HilfevideoProps> = async ({ props }) => {
  const res = await fetch(staticFile(`hilfe/${props.id}/${props.lang}/daten.json`));
  const daten = (await res.json()) as HilfeDaten;
  const fps = 30;
  return {
    durationInFrames: Math.ceil((INTRO_S + daten.dauerTon + 0.6 + OUTRO_S) * fps),
    props: { ...props, daten },
  };
};

export const Hilfevideo: React.FC<HilfevideoProps> = ({ id, lang, untertitelAn, daten }) => {
  const { fps } = useVideoConfig();
  const captions = useMemo(() => (daten ? wortzeitenZuCaptions(daten.woerter) : []), [daten]);
  if (!daten) return null;
  const ordner = `hilfe/${id}/${lang}`;
  const intro = Math.round(INTRO_S * fps);
  const haupt = Math.ceil((daten.dauerTon + 0.6) * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#efede7" }}>
      <Sequence durationInFrames={intro} name="Titel">
        <Titel titel={daten.titel} untertitel={daten.untertitel} kapitel={daten.kapitel} />
      </Sequence>
      <Sequence from={intro} durationInFrames={haupt} name="Aufnahme">
        <Bildschirmaufnahme src={staticFile(`${ordner}/aufnahme.mp4`)} zooms={daten.zooms} hervorhebungen={daten.hervorhebungen} />
        {untertitelAn ? <Untertitel captions={captions} unten={150} /> : null}
        <Audio src={staticFile(`${ordner}/ton.wav`)} />
      </Sequence>
      <Sequence from={intro + haupt} name="Abspann">
        <Abspann zeile={daten.abspann} link={daten.link} />
      </Sequence>
    </AbsoluteFill>
  );
};
