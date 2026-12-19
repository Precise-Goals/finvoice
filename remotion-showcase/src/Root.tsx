import React from "react";
import { AbsoluteFill, Composition, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { Scene01Hero } from "./scenes/Scene01Hero";
import { Scene02VoiceXray } from "./scenes/Scene02VoiceXray";
import { Scene03DashScroll } from "./scenes/Scene03DashScroll";
import { Scene04Forecast } from "./scenes/Scene04Forecast";
import { Scene05Advisor } from "./scenes/Scene05Advisor";
import { Scene06Goals } from "./scenes/Scene06Goals";
import { Scene07EndCard } from "./scenes/Scene07EndCard";

// Exact duration math:
// 320 + 400 + 400 + 380 + 340 + 240 + 200 = 2280 frames
// 6 transitions x 20 frames overlap = -120 frames
// Total = 2160 frames = 36.00 seconds @ 60 fps
const TRANSITION_FRAMES = 20;

export const FinVoiceShowcase: React.FC = () => {
  return (
    <AbsoluteFill>
      <Audio src={staticFile("assets/soundtrack.wav")} volume={0.9} />
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={320}>
          <Scene01Hero />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={400}>
          <Scene02VoiceXray />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={400}>
          <Scene03DashScroll />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={380}>
          <Scene04Forecast />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={340}>
          <Scene05Advisor />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={240}>
          <Scene06Goals />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />

        <TransitionSeries.Sequence durationInFrames={200}>
          <Scene07EndCard />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="FinVoiceShowcase2K"
      component={FinVoiceShowcase}
      durationInFrames={2160}
      fps={60}
      width={2560}
      height={1440}
    />
  );
};
