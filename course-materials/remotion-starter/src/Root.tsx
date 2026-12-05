import React from "react";
import { Composition, Folder } from "remotion";
import { Motion } from "./basics/Motion";
import { HelpVideo, helpVideoMetadata } from "./projects/help-video/HelpVideo";
import { Promo, promoMetadata } from "./projects/promo/Promo";
import { EndCard } from "./scenes/EndCard";
import { Title } from "./scenes/Title";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Templates">
        <Composition
          id="Title"
          component={Title}
          durationInFrames={90}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ title: "Team einladen", subtitle: "So holst du Kolleginnen und Kollegen in Workpine", chapter: "Hilfe · Workpine" }}
        />
        <Composition
          id="EndCard"
          component={EndCard}
          durationInFrames={105}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ line: "Fertig! Dein Team ist an Bord.", link: "workpine.joos-soft-solutions.de" }}
        />
      </Folder>

      <Folder name="Basics">
        <Composition id="Motion" component={Motion} durationInFrames={90} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Project-1-Promo">
        <Composition
          id="Promo-Landscape"
          component={Promo}
          durationInFrames={900}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ lang: "en" }}
          calculateMetadata={promoMetadata}
        />
        <Composition
          id="Promo-Portrait"
          component={Promo}
          durationInFrames={900}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "en" }}
          calculateMetadata={promoMetadata}
        />
      </Folder>

      <Folder name="Project-2-and-3-Help-Videos">
        <Composition
          id="HelpVideo"
          component={HelpVideo}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ id: "invite-team", lang: "en", burnInCaptions: true }}
          calculateMetadata={helpVideoMetadata}
        />
      </Folder>
    </>
  );
};
