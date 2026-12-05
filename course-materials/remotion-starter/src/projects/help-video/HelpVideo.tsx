import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, staticFile, useVideoConfig } from "remotion";
import { EndCard } from "../../scenes/EndCard";
import { ScreenRecording, type Region } from "../../scenes/ScreenRecording";
import { Title } from "../../scenes/Title";
import { Captions, wordsToCaptions, type Word } from "../../scenes/Captions";

// Everything the pipeline produces for a help video (public/help/<id>/<lang>/data.json)
export type HelpData = {
  title: string;
  subtitle?: string;
  chapter?: string;
  endCard: string;
  link?: string;
  audioDuration: number;
  words: Word[];
  zooms: Region[];
  highlights: Region[];
};

export type HelpVideoProps = {
  id: string;
  lang: "de" | "en";
  burnInCaptions: boolean;
  data?: HelpData;
};

export const INTRO_S = 2.5;
export const OUTRO_S = 3.5;

// The audio length determines the video length (lesson 5.4)
export const helpVideoMetadata: CalculateMetadataFunction<HelpVideoProps> = async ({ props }) => {
  const res = await fetch(staticFile(`help/${props.id}/${props.lang}/data.json`));
  const data = (await res.json()) as HelpData;
  const fps = 30;
  return {
    durationInFrames: Math.ceil((INTRO_S + data.audioDuration + 0.6 + OUTRO_S) * fps),
    props: { ...props, data },
  };
};

export const HelpVideo: React.FC<HelpVideoProps> = ({ id, lang, burnInCaptions, data }) => {
  const { fps } = useVideoConfig();
  const captions = useMemo(() => (data ? wordsToCaptions(data.words) : []), [data]);
  if (!data) return null;
  const folder = `help/${id}/${lang}`;
  const intro = Math.round(INTRO_S * fps);
  const main = Math.ceil((data.audioDuration + 0.6) * fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#efede7" }}>
      <Sequence durationInFrames={intro} name="Title">
        <Title title={data.title} subtitle={data.subtitle} chapter={data.chapter} />
      </Sequence>
      <Sequence from={intro} durationInFrames={main} name="Recording">
        <ScreenRecording src={staticFile(`${folder}/recording.mp4`)} zooms={data.zooms} highlights={data.highlights} />
        {burnInCaptions ? <Captions captions={captions} bottom={150} /> : null}
        <Audio src={staticFile(`${folder}/voice.wav`)} />
      </Sequence>
      <Sequence from={intro + main} name="EndCard">
        <EndCard line={data.endCard} link={data.link} />
      </Sequence>
    </AbsoluteFill>
  );
};
