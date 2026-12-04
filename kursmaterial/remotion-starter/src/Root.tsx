import React from "react";
import { Composition, Folder } from "remotion";
import { Bewegung } from "./grundlagen/Bewegung";
import { Hilfevideo, hilfevideoMetadaten, type HilfevideoProps } from "./projekte/hilfevideo/Hilfevideo";
import { Promo, promoMetadaten, type PromoProps } from "./projekte/promo/Promo";
import { Abspann, type AbspannProps } from "./szenen/Abspann";
import { Titel, type TitelProps } from "./szenen/Titel";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Vorlagen">
        <Composition
          id="Titel"
          component={Titel}
          durationInFrames={90}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ titel: "Team einladen", untertitel: "So holst du Kolleginnen und Kollegen in Workpine", kapitel: "Hilfe · Workpine" } satisfies TitelProps}
        />
        <Composition
          id="Abspann"
          component={Abspann}
          durationInFrames={105}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ zeile: "Fertig! Dein Team ist an Bord.", link: "workpine.joos-soft-solutions.de" } satisfies AbspannProps}
        />
      </Folder>

      <Folder name="Grundlagen">
        <Composition id="Bewegung" component={Bewegung} durationInFrames={90} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Projekt-1-Promo">
        <Composition
          id="Promo-Quer"
          component={Promo}
          durationInFrames={900}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ lang: "de" } satisfies PromoProps}
          calculateMetadata={promoMetadaten}
        />
        <Composition
          id="Promo-Hoch"
          component={Promo}
          durationInFrames={900}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "de" } satisfies PromoProps}
          calculateMetadata={promoMetadaten}
        />
      </Folder>

      <Folder name="Projekt-2-und-3-Hilfevideos">
        <Composition
          id="Hilfevideo"
          component={Hilfevideo}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ id: "team-einladen", lang: "de", untertitelAn: true } satisfies HilfevideoProps}
          calculateMetadata={hilfevideoMetadaten}
        />
      </Folder>
    </>
  );
};
