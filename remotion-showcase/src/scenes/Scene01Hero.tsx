import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { PhoneMockup } from "../components/PhoneMockup";
import { OdometerValue } from "../components/OdometerValue";
import { GeminiSparkle, PoweredByGooglePill } from "../components/GoogleMarks";

export const Scene01Hero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Beat 1 (f0-f62): Centered kinetic FinVoice. brand opener
  const openerIn = spring({ frame, fps, config: { damping: 24, stiffness: 180 } });
  const openerOut = interpolate(frame, [46, 66], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Beat 2 (f58-f320): Split 2K Editorial Hero with home.png
  const heroIn = spring({
    frame: Math.max(0, frame - 56),
    fps,
    config: { damping: 26, stiffness: 150 },
  });
  const phoneIn = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 22, stiffness: 130 },
  });
  const cardIn = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 24, stiffness: 140 },
  });

  const phoneRotY = interpolate(frame, [68, 320], [-9, -3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phoneFloat = Math.sin((frame - 68) * 0.04) * 8;
  const chromeOpacity = interpolate(frame, [54, 74], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <StudioBackdrop chapter="01 · Editorial Overview" showChrome={chromeOpacity > 0.02}>
      {/* Opener Brand Lockup */}
      {openerOut > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 34,
            opacity: openerOut,
            scale: `${interpolate(openerIn, [0, 1], [0.92, 1])}`,
            translate: `0px ${interpolate(openerOut, [0, 1], [-36, 0])}px`,
            zIndex: 15,
          }}
        >
          <div
            style={{
              fontSize: 184,
              fontWeight: 700,
              letterSpacing: "-0.05em",
              color: PALETTE.ink,
              lineHeight: 1,
            }}
          >
            FinVoice
            <span style={{ color: PALETTE.blue }}>.</span>
          </div>
          <PoweredByGooglePill label="Powered by Google Gemini 4 Live · Gemini 3.8 Flash · Firebase" />
        </div>
      )}

      {/* Main 2K Split Hero Stage */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "160px 140px 96px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 88,
          opacity: heroIn,
        }}
      >
        {/* Left Editorial Column */}
        <div
          style={{
            flex: "1 1 0",
            maxWidth: 1320,
            display: "flex",
            flexDirection: "column",
            gap: 36,
            translate: `0px ${interpolate(heroIn, [0, 1], [44, 0])}px`,
          }}
        >
          {/* Eyebrow */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: "12px 24px",
              borderRadius: 9999,
              backgroundColor: PALETTE.surface,
              border: `1px solid ${PALETTE.border}`,
              width: "fit-content",
              boxShadow: "0 6px 20px rgba(17,17,19,0.04)",
            }}
          >
            <GeminiSparkle size={22} idSuffix="hero-eye" />
            <span
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: PALETTE.inkSoft,
                letterSpacing: "-0.015em",
              }}
            >
              Multilingual Voice & Text AI Finance for INR
            </span>
          </div>

          {/* Monumental 2K Headline */}
          <h1
            style={{
              margin: 0,
              fontSize: 118,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: "-0.045em",
              color: PALETTE.ink,
            }}
          >
            Speak once.
            <br />
            Every rupee structured.
          </h1>

          {/* Subtitle */}
          <p
            style={{
              margin: 0,
              fontSize: 36,
              lineHeight: 1.42,
              color: PALETTE.secondary,
              maxWidth: 1020,
              letterSpacing: "-0.015em",
            }}
          >
            Hold the Floating Dynamic Island orb and speak naturally. Instant structured
            breakdown, atomic Firebase ledger sync, and exact 90-day forecasting.
          </p>

          {/* Live Balance Squircle Bento */}
          <div
            style={{
              marginTop: 10,
              padding: "36px 42px",
              borderRadius: 32,
              backgroundColor: PALETTE.surface,
              border: `1px solid ${PALETTE.border}`,
              boxShadow: PALETTE.shadowCard,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 40,
              opacity: cardIn,
              translate: `0px ${interpolate(cardIn, [0, 1], [32, 0])}px`,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ fontSize: 24, fontWeight: 500, color: PALETTE.meta }}>
                Live vault balance
              </span>
              <OdometerValue
                from={0}
                to={4000}
                startFrame={92}
                endFrame={185}
                style={{
                  fontSize: 88,
                  fontWeight: 700,
                  color: PALETTE.ink,
                  lineHeight: 1.05,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 16,
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 20px",
                  borderRadius: 9999,
                  backgroundColor: PALETTE.inflowBg,
                  color: PALETTE.inflow,
                  fontSize: 22,
                  fontWeight: 600,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: PALETTE.inflow,
                  }}
                />
                Atomic Firebase Sync
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {["English", "हिन्दी", "मराठी", "70+ Languages"].map((lang) => (
                  <span
                    key={lang}
                    style={{
                      padding: "8px 18px",
                      borderRadius: 9999,
                      backgroundColor: PALETTE.stone,
                      color: PALETTE.inkSoft,
                      fontSize: 21,
                      fontWeight: 500,
                    }}
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sculpted Studio Phone Frame (home.png) */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 640,
            flexShrink: 0,
          }}
        >
          <PhoneMockup
            screen="home.png"
            width={490}
            rotateYDeg={phoneRotY}
            rotateXDeg={2}
            opacity={phoneIn}
            translateY={interpolate(phoneIn, [0, 1], [90, 0]) + phoneFloat}
            scale={interpolate(phoneIn, [0, 1], [0.94, 1])}
          />

          {/* Subtle floating callout badge anchored cleanly below phone bezel */}
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: -78,
              transform: "translateX(-50%)",
              padding: "14px 28px",
              borderRadius: 9999,
              backgroundColor: PALETTE.ink,
              color: "#FFFFFF",
              fontSize: 21,
              fontWeight: 600,
              whiteSpace: "nowrap",
              boxShadow: "0 20px 44px rgba(17,17,19,0.22)",
              opacity: cardIn,
              translate: `0px ${interpolate(cardIn, [0, 1], [24, 0])}px`,
            }}
          >
            Dynamic Island Dock · Push-to-Talk
          </div>
        </div>
      </div>
    </StudioBackdrop>
  );
};
