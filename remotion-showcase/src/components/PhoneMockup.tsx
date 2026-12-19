import React from "react";
import { Img, staticFile } from "remotion";
import { PALETTE } from "../theme";

type ScreenKey = "home.png" | "dash.jpeg" | "chatbox.jpeg" | "goals.jpeg";

interface PhoneMockupProps {
  screen: ScreenKey;
  width?: number;
  scrollOffset?: number;
  rotateYDeg?: number;
  rotateXDeg?: number;
  scale?: number;
  translateY?: number;
  opacity?: number;
}

// Native pixel geometry + exact top browser-bar crop ratios so zero Android/Chrome bar is visible
const SCREEN_SPEC: Record<
  ScreenKey,
  { nativeW: number; nativeH: number; cropTopPct: number; viewportAspect: number }
> = {
  "home.png": { nativeW: 391, nativeH: 849, cropTopPct: 0.0, viewportAspect: 2.1 },
  "dash.jpeg": { nativeW: 657, nativeH: 4160, cropTopPct: 0.0525, viewportAspect: 2.02 },
  "chatbox.jpeg": { nativeW: 720, nativeH: 1600, cropTopPct: 0.133, viewportAspect: 1.87 },
  "goals.jpeg": { nativeW: 720, nativeH: 1600, cropTopPct: 0.1075, viewportAspect: 1.92 },
};

export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  screen,
  width = 486,
  scrollOffset = 0,
  rotateYDeg = 0,
  rotateXDeg = 0,
  scale = 1,
  translateY = 0,
  opacity = 1,
}) => {
  const spec = SCREEN_SPEC[screen];
  const bezelPad = Math.round(width * 0.028);
  const screenW = width - bezelPad * 2;
  const screenH = Math.round(screenW * spec.viewportAspect);
  const outerH = screenH + bezelPad * 2;

  const imgScaledH = screenW * (spec.nativeH / spec.nativeW);
  const baseCropPx = imgScaledH * spec.cropTopPct;
  const maxScroll = Math.max(0, imgScaledH - baseCropPx - screenH - 20);
  const clampedScroll = Math.max(0, Math.min(scrollOffset, maxScroll));

  return (
    <div
      style={{
        width,
        height: outerH,
        opacity,
        transform: `perspective(1800px) translateY(${translateY}px) scale(${scale}) rotateY(${rotateYDeg}deg) rotateX(${rotateXDeg}deg)`,
        transformStyle: "preserve-3d",
        position: "relative",
        flexShrink: 0,
      }}
    >
      {/* Titanium / Space-Black Sculpted Hardware Chassis */}
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: Math.round(width * 0.125),
          padding: bezelPad,
          background:
            "linear-gradient(145deg, #2C2C30 0%, #141416 48%, #222226 100%)",
          boxShadow: `${PALETTE.shadowPhone}, inset 0 1.5px 1px rgba(255,255,255,0.28), inset 0 -1.5px 2px rgba(0,0,0,0.6)`,
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        {/* Inner OLED Screen Viewport (overflow hidden crops browser bar cleanly) */}
        <div
          style={{
            width: screenW,
            height: screenH,
            borderRadius: Math.round(width * 0.098),
            overflow: "hidden",
            backgroundColor: PALETTE.canvas,
            position: "relative",
            boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.08)",
          }}
        >
          <Img
            src={staticFile(`assets/${screen}`)}
            style={{
              width: screenW,
              height: imgScaledH,
              display: "block",
              translate: `0px ${-(baseCropPx + clampedScroll)}px`,
            }}
          />

          {/* Subtle top specular glass reflection */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: Math.round(width * 0.098),
              background:
                "linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 32%)",
              pointerEvents: "none",
            }}
          />
        </div>
      </div>
    </div>
  );
};
