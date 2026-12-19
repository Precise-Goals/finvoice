import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { PhoneMockup } from "../components/PhoneMockup";
import { OdometerValue } from "../components/OdometerValue";

export const Scene03DashScroll: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 24, stiffness: 150 } });

  // Silky choreographed vertical scroll through full real dash.jpeg (from KPIs -> Trajectory -> Donut -> Categories -> Ledger)
  const scrollOffset = interpolate(frame, [30, 345], [0, 1780], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.32, 0.04, 0.24, 1),
  });

  // Synchronized bento card reveals
  const c1 = spring({ frame: Math.max(0, frame - 16), fps, config: { damping: 24, stiffness: 160 } });
  const c2 = spring({ frame: Math.max(0, frame - 78), fps, config: { damping: 24, stiffness: 160 } });
  const c3 = spring({ frame: Math.max(0, frame - 148), fps, config: { damping: 24, stiffness: 160 } });
  const c4 = spring({ frame: Math.max(0, frame - 210), fps, config: { damping: 24, stiffness: 160 } });

  const donutSweep = interpolate(frame, [86, 170], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const donutCirc = 2 * Math.PI * 64;

  // Balance rolls 0 -> 7000 -> 4000 across scene
  const balanceStage =
    frame < 105 ? { from: 0, to: 7000, start: 22, end: 88 } : { from: 7000, to: 4000, start: 105, end: 165 };

  return (
    <StudioBackdrop chapter="03 · Live Dashboard & Ledger">
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "148px 128px 84px",
          display: "flex",
          alignItems: "center",
          gap: 92,
        }}
      >
        {/* Left — Cropped Real dash.jpeg Scrolling Inside Studio Phone Bezel */}
        <div
          style={{
            width: 560,
            flexShrink: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <PhoneMockup
            screen="dash.jpeg"
            width={488}
            scrollOffset={scrollOffset}
            rotateYDeg={interpolate(frame, [0, 400], [7, 3], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            rotateXDeg={1.5}
            opacity={enter}
            translateY={interpolate(enter, [0, 1], [64, 0])}
          />
        </div>

        {/* Right — Synchronized 2K Macro Bento Cards */}
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            flexDirection: "column",
            gap: 34,
          }}
        >
          <div
            style={{
              opacity: enter,
              translate: `0px ${interpolate(enter, [0, 1], [28, 0])}px`,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 88,
                fontWeight: 700,
                lineHeight: 1.03,
                letterSpacing: "-0.04em",
                color: PALETTE.ink,
              }}
            >
              Every rupee synced
              <br />
              in a single frame.
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 28,
            }}
          >
            {/* Card 1: Odometer Balance */}
            <div
              style={{
                padding: "36px 38px",
                borderRadius: 30,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.border}`,
                boxShadow: PALETTE.shadowCard,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 20,
                opacity: c1,
                translate: `0px ${interpolate(c1, [0, 1], [30, 0])}px`,
              }}
            >
              <span style={{ fontSize: 24, fontWeight: 500, color: PALETTE.meta }}>
                Total balance
              </span>
              <OdometerValue
                from={balanceStage.from}
                to={balanceStage.to}
                startFrame={balanceStage.start}
                endFrame={balanceStage.end}
                style={{ fontSize: 82, fontWeight: 700, color: PALETTE.ink, lineHeight: 1 }}
              />
              <div style={{ display: "flex", gap: 16, fontSize: 22, fontWeight: 600 }}>
                <span style={{ color: PALETTE.inflow }}>In +₹7,000</span>
                <span style={{ color: PALETTE.meta }}>·</span>
                <span style={{ color: PALETTE.outflow }}>Out -₹3,000</span>
              </div>
            </div>

            {/* Card 2: Animated SVG Category Mix Donut */}
            <div
              style={{
                padding: "36px 38px",
                borderRadius: 30,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.border}`,
                boxShadow: PALETTE.shadowCard,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 24,
                opacity: c2,
                translate: `0px ${interpolate(c2, [0, 1], [30, 0])}px`,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <span style={{ fontSize: 24, fontWeight: 500, color: PALETTE.meta }}>
                  Category mix
                </span>
                <span style={{ fontSize: 46, fontWeight: 700, color: PALETTE.ink }}>
                  Food
                </span>
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 600,
                    color: PALETTE.secondary,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  ₹3,000 · 100%
                </span>
              </div>

              <svg width={168} height={168} style={{ rotate: "-90deg", flexShrink: 0 }}>
                <circle
                  cx={84}
                  cy={84}
                  r={64}
                  fill="none"
                  stroke={PALETTE.stone}
                  strokeWidth={24}
                />
                <circle
                  cx={84}
                  cy={84}
                  r={64}
                  fill="none"
                  stroke={PALETTE.ink}
                  strokeWidth={24}
                  strokeLinecap="round"
                  strokeDasharray={donutCirc}
                  strokeDashoffset={donutCirc * (1 - donutSweep)}
                />
              </svg>
            </div>

            {/* Card 3: Live Atomic Ledger Entries */}
            <div
              style={{
                gridColumn: "span 2",
                padding: "32px 38px",
                borderRadius: 30,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.border}`,
                boxShadow: PALETTE.shadowCard,
                display: "flex",
                flexDirection: "column",
                gap: 18,
                opacity: c3,
                translate: `0px ${interpolate(c3, [0, 1], [30, 0])}px`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 24, fontWeight: 600, color: PALETTE.ink }}>
                  Recent atomic ledger
                </span>
                <span style={{ fontSize: 21, color: PALETTE.meta }}>
                  Synced automatically via Speak or Text
                </span>
              </div>

              {[
                {
                  title: "Earned 7000",
                  meta: "Income · Instant RTDB commit",
                  amt: "+₹7,000",
                  pos: true,
                },
                {
                  title: "Monthly mess food expense",
                  meta: "Expense · Food · Auto-categorized",
                  amt: "-₹3,000",
                  pos: false,
                },
              ].map((row) => (
                <div
                  key={row.title}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "20px 26px",
                    borderRadius: 20,
                    backgroundColor: PALETTE.canvas,
                    border: `1px solid ${PALETTE.border}`,
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 26, fontWeight: 600, color: PALETTE.ink }}>
                      {row.title}
                    </span>
                    <span style={{ fontSize: 20, color: PALETTE.meta }}>{row.meta}</span>
                  </div>
                  <span
                    style={{
                      fontSize: 30,
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                      color: row.pos ? PALETTE.inflow : PALETTE.outflow,
                    }}
                  >
                    {row.amt}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 1-Step Quick Entry Pill */}
          <div
            style={{
              padding: "20px 30px",
              borderRadius: 9999,
              backgroundColor: PALETTE.ink,
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: c4,
              translate: `0px ${interpolate(c4, [0, 1], [24, 0])}px`,
            }}
          >
            <span style={{ fontSize: 24, fontWeight: 600 }}>
              Prefer typing? Press Ctrl + K for 1-step natural text entry.
            </span>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: 9999,
                backgroundColor: "rgba(255,255,255,0.14)",
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              Zero manual forms
            </span>
          </div>
        </div>
      </div>
    </StudioBackdrop>
  );
};
