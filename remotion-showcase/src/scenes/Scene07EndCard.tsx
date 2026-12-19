import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { PhoneMockup } from "../components/PhoneMockup";
import { FirebaseFlameMark, GeminiSparkle, GoogleMicroDots } from "../components/GoogleMarks";

export const Scene07EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const galleryIn = spring({ frame, fps, config: { damping: 24, stiffness: 145 } });
  const lockupIn = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 24, stiffness: 140 },
  });

  // Gallery smoothly softens back as final keynote lockup takes center stage
  const galleryFade = interpolate(frame, [40, 88], [0.95, 0.22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const fadeOut = interpolate(frame, [172, 200], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const phones: Array<{
    screen: "home.png" | "dash.jpeg" | "chatbox.jpeg" | "goals.jpeg";
    x: number;
    y: number;
    rotY: number;
  }> = [
    { screen: "home.png", x: -760, y: 20, rotY: 14 },
    { screen: "dash.jpeg", x: -260, y: -30, rotY: 5 },
    { screen: "chatbox.jpeg", x: 260, y: -30, rotY: -5 },
    { screen: "goals.jpeg", x: 760, y: 20, rotY: -14 },
  ];

  return (
    <StudioBackdrop chapter="07 · FinVoice. Powered by Google" showChrome={false}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: fadeOut,
        }}
      >
        {/* 4-Screen 2.5D Studio Fan-Out Gallery */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: galleryIn * galleryFade,
          }}
        >
          {phones.map((p) => (
            <div
              key={p.screen}
              style={{
                position: "absolute",
                translate: `${p.x * galleryIn}px ${p.y + interpolate(galleryIn, [0, 1], [80, 0])}px`,
              }}
            >
              <PhoneMockup
                screen={p.screen}
                width={380}
                rotateYDeg={p.rotY}
                rotateXDeg={3}
                scrollOffset={p.screen === "dash.jpeg" ? 320 : 0}
              />
            </div>
          ))}
        </div>

        {/* Center Keynote Lockup Card */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            padding: "76px 104px",
            borderRadius: 48,
            backgroundColor: "rgba(255, 255, 255, 0.92)",
            border: `1px solid ${PALETTE.border}`,
            boxShadow: "0 48px 120px rgba(17, 17, 19, 0.12)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 28,
            opacity: lockupIn,
            scale: `${interpolate(lockupIn, [0, 1], [0.92, 1])}`,
            translate: `0px ${interpolate(lockupIn, [0, 1], [36, 0])}px`,
          }}
        >
          <div
            style={{
              fontSize: 158,
              fontWeight: 700,
              letterSpacing: "-0.05em",
              color: PALETTE.ink,
              lineHeight: 0.98,
            }}
          >
            FinVoice
            <span style={{ color: PALETTE.blue }}>.</span>
          </div>

          <div
            style={{
              fontSize: 44,
              fontWeight: 500,
              letterSpacing: "-0.02em",
              color: PALETTE.secondary,
            }}
          >
            Speak once. Every rupee structured.
          </div>

          {/* Powered by Google Technologies Stack Bar */}
          <div
            style={{
              marginTop: 18,
              display: "flex",
              alignItems: "center",
              gap: 18,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 28px",
                borderRadius: 9999,
                backgroundColor: PALETTE.canvas,
                border: `1px solid ${PALETTE.border}`,
                fontSize: 24,
                fontWeight: 600,
                color: PALETTE.ink,
              }}
            >
              <GeminiSparkle size={24} idSuffix="end-live" />
              Google Gemini 4 Live
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 28px",
                borderRadius: 9999,
                backgroundColor: PALETTE.canvas,
                border: `1px solid ${PALETTE.border}`,
                fontSize: 24,
                fontWeight: 600,
                color: PALETTE.ink,
              }}
            >
              <GeminiSparkle size={24} idSuffix="end-flash" />
              Google Gemini 3.8 Flash
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 28px",
                borderRadius: 9999,
                backgroundColor: PALETTE.canvas,
                border: `1px solid ${PALETTE.border}`,
                fontSize: 24,
                fontWeight: 600,
                color: PALETTE.ink,
              }}
            >
              <FirebaseFlameMark size={24} />
              Google Firebase
            </div>
          </div>

          <div
            style={{
              marginTop: 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 14,
              fontSize: 22,
              fontWeight: 500,
              color: PALETTE.meta,
            }}
          >
            <GoogleMicroDots size={9} />
            <span>Built with Google AI & Firebase Technologies</span>
          </div>
        </div>
      </div>
    </StudioBackdrop>
  );
};
