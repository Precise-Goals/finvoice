import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { PhoneMockup } from "../components/PhoneMockup";
import { FirebaseFlameMark, GeminiSparkle } from "../components/GoogleMarks";

export const Scene05Advisor: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 24, stiffness: 155 } });

  const tools = [
    {
      name: "getAccountSummary()",
      result: "Balance ₹4,000 · Inflow ₹7,000 · Outflow ₹3,000",
      tag: "Live RTDB",
      trigger: 36,
    },
    {
      name: "getGoalsGapAnalysis()",
      result: "Goal: BMW 1000RR · Target ₹70,00,000 (70 Lakhs)",
      tag: "Goal Vault",
      trigger: 94,
    },
    {
      name: "getCashFlowForecast(90)",
      result: "₹50k/mo internship plan · Daily cap ₹150–₹200/day",
      tag: "EWMA Engine",
      trigger: 154,
    },
  ];

  return (
    <StudioBackdrop chapter="05 · Gemini 3.8 Flash Grounded Advisor">
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "148px 128px 84px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 88,
        }}
      >
        {/* Left — Grounded Function-Calling Visualization */}
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            flexDirection: "column",
            gap: 32,
            opacity: enter,
            translate: `0px ${interpolate(enter, [0, 1], [32, 0])}px`,
          }}
        >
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
            }}
          >
            <GeminiSparkle size={22} idSuffix="adv-tag" />
            <span style={{ fontSize: 23, fontWeight: 600, color: PALETTE.blue }}>
              Google Gemini 3.8 Flash · Live Tool Calling
            </span>
          </div>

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
            Grounded advice.
            <br />
            Zero guesswork.
          </h2>

          <p
            style={{
              margin: 0,
              fontSize: 31,
              lineHeight: 1.42,
              color: PALETTE.secondary,
              maxWidth: 1120,
            }}
          >
            Ask complex what-if questions in plain language. Gemini 3.8 Flash invokes live
            financial functions directly against your Firebase ledger.
          </p>

          {/* Animated Tool Execution Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 6 }}>
            {tools.map((tool) => {
              const s = spring({
                frame: Math.max(0, frame - tool.trigger),
                fps,
                config: { damping: 24, stiffness: 165 },
              });
              const resolved = frame >= tool.trigger + 24;

              return (
                <div
                  key={tool.name}
                  style={{
                    padding: "26px 32px",
                    borderRadius: 26,
                    backgroundColor: PALETTE.surface,
                    border: `2px solid ${resolved ? PALETTE.blue : PALETTE.border}`,
                    boxShadow: PALETTE.shadowCard,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    opacity: interpolate(s, [0, 1], [0.3, 1]),
                    translate: `${interpolate(s, [0, 1], [-28, 0])}px 0px`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          backgroundColor: resolved ? PALETTE.inflow : PALETTE.blue,
                        }}
                      />
                      <span
                        style={{
                          fontSize: 27,
                          fontWeight: 700,
                          color: PALETTE.ink,
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {tool.name}
                      </span>
                    </div>
                    <span
                      style={{
                        padding: "6px 16px",
                        borderRadius: 9999,
                        backgroundColor: resolved ? PALETTE.inflowBg : PALETTE.blueSoft,
                        color: resolved ? PALETTE.inflow : PALETTE.blue,
                        fontSize: 19,
                        fontWeight: 600,
                      }}
                    >
                      {resolved ? `✓ ${tool.tag}` : "Executing…"}
                    </span>
                  </div>
                  <span style={{ fontSize: 24, color: PALETTE.secondary, fontWeight: 500 }}>
                    {tool.result}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Firestore Sync Bar */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 14,
              padding: "16px 26px",
              borderRadius: 9999,
              backgroundColor: PALETTE.surface,
              border: `1px solid ${PALETTE.border}`,
              width: "fit-content",
            }}
          >
            <FirebaseFlameMark size={24} />
            <span style={{ fontSize: 22, fontWeight: 600, color: PALETTE.inkSoft }}>
              Persisted to Cloud Firestore · Bidirectional chat-to-ledger logging
            </span>
          </div>
        </div>

        {/* Right — Real Cropped chatbox.jpeg Inside Studio Phone Frame */}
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
            screen="chatbox.jpeg"
            width={492}
            rotateYDeg={interpolate(frame, [0, 340], [-8, -3], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            rotateXDeg={1.5}
            opacity={enter}
            translateY={interpolate(enter, [0, 1], [72, 0])}
          />
        </div>
      </div>
    </StudioBackdrop>
  );
};
