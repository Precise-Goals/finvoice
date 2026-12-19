import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { FirebaseFlameMark, GeminiSparkle } from "../components/GoogleMarks";

const TRANSCRIPT = "Earned 7,000 freelance, paid 3,000 monthly mess food";

export const Scene02VoiceXray: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = spring({ frame, fps, config: { damping: 26, stiffness: 160 } });
  const isListening = frame >= 28 && frame < 235;
  const isAutoSaved = frame >= 235;

  // Streaming transcript words
  const visibleChars = Math.floor(
    interpolate(frame, [42, 168], [0, TRANSCRIPT.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // 1.35s Auto-Pause Radial Ring (f168 -> f235)
  const pauseProgress = interpolate(frame, [168, 235], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // 4-node data-flow activation timings
  const nodeTriggers = [32, 96, 178, 245];
  const packetProgress = [
    interpolate(frame, [62, 112], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [145, 195], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(frame, [215, 265], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  ];

  const nodes = [
    {
      idx: "01",
      title: "voiceMutex.js",
      sub: "Atomic hardware lock · Native browser microphone capture",
      badge: "LOCKED · TOKEN #1",
      color: PALETTE.ink,
      icon: null,
    },
    {
      idx: "02",
      title: "Google Gemini 4 Live",
      sub: "v1beta BidiGenerateContent WebSocket · 70+ languages streaming",
      badge: "gemini-4-live",
      color: PALETTE.blue,
      icon: <GeminiSparkle size={26} idSuffix="xray-live" />,
    },
    {
      idx: "03",
      title: "Gemini 3.8 Flash + INR Regex",
      sub: "Structured JSON breakdown across 7 categories & Indian units",
      badge: "gemini-3.8-flash",
      color: PALETTE.gBlue,
      icon: <GeminiSparkle size={26} idSuffix="xray-flash" />,
    },
    {
      idx: "04",
      title: "Google Firebase Realtime DB",
      sub: "Atomic runTransaction commit · <16ms optimistic UI hydration",
      badge: "COMMITTED",
      color: PALETTE.inflow,
      icon: <FirebaseFlameMark size={26} />,
    },
  ];

  const ringCirc = 2 * Math.PI * 84;

  return (
    <StudioBackdrop chapter="02 · Gemini 4 Live & Data Pipeline">
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "148px 120px 84px",
          display: "flex",
          alignItems: "stretch",
          gap: 68,
        }}
      >
        {/* Left Column — Tactile Push-to-Talk Mic Orb & Auto-Pause */}
        <div
          style={{
            width: 980,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            opacity: headerIn,
            translate: `0px ${interpolate(headerIn, [0, 1], [30, 0])}px`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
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
              Hold. Speak.
              <br />
              Auto-pause.
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 31,
                lineHeight: 1.4,
                color: PALETTE.secondary,
              }}
            >
              One atomic microphone session. Stop talking for 1.35s and FinVoice saves directly
              to your live ledger.
            </p>
          </div>

          {/* Interactive Mic Orb Stage Card */}
          <div
            style={{
              padding: "46px 44px",
              borderRadius: 36,
              backgroundColor: PALETTE.surface,
              border: `1px solid ${PALETTE.border}`,
              boxShadow: PALETTE.shadowCard,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 34,
            }}
          >
            {/* Protruding Mic Orb with Sonic Rings + 1.35s Auto-Pause Arc */}
            <div
              style={{
                position: "relative",
                width: 220,
                height: 220,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* Concentric Blue Sonic Ripples while listening */}
              {isListening &&
                [0, 1, 2].map((r) => {
                  const p = ((frame - 28 + r * 24) % 72) / 72;
                  return (
                    <div
                      key={r}
                      style={{
                        position: "absolute",
                        width: 148,
                        height: 148,
                        borderRadius: "50%",
                        border: `3px solid ${PALETTE.blue}`,
                        scale: `${1 + p * 0.65}`,
                        opacity: (1 - p) * 0.55,
                      }}
                    />
                  );
                })}

              {/* 1.35s Auto-Pause Progress Ring */}
              <svg
                width={196}
                height={196}
                style={{ position: "absolute", rotate: "-90deg" }}
              >
                <circle
                  cx={98}
                  cy={98}
                  r={84}
                  fill="none"
                  stroke={PALETTE.stone}
                  strokeWidth={6}
                />
                <circle
                  cx={98}
                  cy={98}
                  r={84}
                  fill="none"
                  stroke={isAutoSaved ? PALETTE.inflow : PALETTE.blue}
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringCirc * (1 - pauseProgress)}
                />
              </svg>

              {/* Center Orb */}
              <div
                style={{
                  width: 138,
                  height: 138,
                  borderRadius: "50%",
                  backgroundColor: isAutoSaved
                    ? PALETTE.inflow
                    : isListening
                    ? PALETTE.blue
                    : PALETTE.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isListening
                    ? "0 20px 48px rgba(0, 113, 227, 0.36)"
                    : "0 18px 40px rgba(17, 17, 19, 0.24)",
                  scale: `${isListening ? 1.05 : 1}`,
                }}
              >
                {isAutoSaved ? (
                  <svg width={56} height={56} viewBox="0 0 24 24" fill="none">
                    <path
                      d="M5 13L9.5 17.5L19 7"
                      stroke="#FFFFFF"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg width={54} height={54} viewBox="0 0 24 24" fill="none">
                    <rect x="9" y="3" width="6" height="11" rx="3" stroke="#FFFFFF" strokeWidth="2.1" />
                    <path
                      d="M5 11C5 14.866 8.134 18 12 18C15.866 18 19 14.866 19 11M12 18V21M9 21H15"
                      stroke="#FFFFFF"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
            </div>

            {/* 24-Bar Live Equalizer */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                height: 58,
              }}
            >
              {Array.from({ length: 24 }).map((_, i) => {
                const wave = isListening
                  ? 0.25 +
                    0.75 *
                      Math.abs(
                        Math.sin(frame * 0.2 + i * 0.55) *
                          Math.cos(frame * 0.08 + i * 0.25)
                      )
                  : 0.16;
                return (
                  <div
                    key={i}
                    style={{
                      width: 8,
                      height: Math.round(14 + wave * 42),
                      borderRadius: 9999,
                      backgroundColor: isAutoSaved
                        ? PALETTE.inflow
                        : isListening
                        ? PALETTE.blue
                        : PALETTE.stone,
                    }}
                  />
                );
              })}
            </div>

            {/* Live Streaming Transcript Pill */}
            <div
              style={{
                width: "100%",
                padding: "22px 28px",
                borderRadius: 22,
                backgroundColor: isAutoSaved ? PALETTE.inflowBg : PALETTE.canvas,
                border: `1px solid ${isAutoSaved ? "rgba(21,128,61,0.25)" : PALETTE.border}`,
                textAlign: "center",
                minHeight: 92,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  color: PALETTE.ink,
                  letterSpacing: "-0.015em",
                }}
              >
                {visibleChars > 0 ? `“${TRANSCRIPT.slice(0, visibleChars)}”` : "Listening…"}
              </span>
              <span
                style={{
                  fontSize: 21,
                  fontWeight: 500,
                  color: isAutoSaved ? PALETTE.inflow : PALETTE.secondary,
                }}
              >
                {isAutoSaved
                  ? "1.35s silence detected · Saved atomically in <16ms"
                  : frame >= 168
                  ? "Detecting silence pause (1.35s)…"
                  : "Streaming audio via Gemini 4 Live"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column — Animated 4-Node Data-Flow X-Ray */}
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          {nodes.map((node, idx) => {
            const active = spring({
              frame: Math.max(0, frame - nodeTriggers[idx]),
              fps,
              config: { damping: 24, stiffness: 170 },
            });
            const isLit = frame >= nodeTriggers[idx];

            return (
              <React.Fragment key={node.idx}>
                <div
                  style={{
                    padding: "28px 34px",
                    borderRadius: 28,
                    backgroundColor: PALETTE.surface,
                    border: `2px solid ${isLit ? node.color : PALETTE.border}`,
                    boxShadow: isLit
                      ? `0 20px 52px rgba(17,17,19,0.08)`
                      : "0 8px 24px rgba(17,17,19,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    opacity: interpolate(active, [0, 1], [0.45, 1]),
                    translate: `${interpolate(active, [0, 1], [28, 0])}px 0px`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <span
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          backgroundColor: isLit ? node.color : PALETTE.stone,
                          color: isLit ? "#FFFFFF" : PALETTE.secondary,
                          fontSize: 22,
                          fontWeight: 700,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {node.idx}
                      </span>
                      {node.icon}
                      <span
                        style={{
                          fontSize: 32,
                          fontWeight: 700,
                          letterSpacing: "-0.025em",
                          color: PALETTE.ink,
                        }}
                      >
                        {node.title}
                      </span>
                    </div>

                    <span
                      style={{
                        padding: "8px 18px",
                        borderRadius: 9999,
                        backgroundColor: PALETTE.canvas,
                        border: `1px solid ${PALETTE.border}`,
                        fontSize: 20,
                        fontWeight: 600,
                        color: isLit ? node.color : PALETTE.meta,
                      }}
                    >
                      {node.badge}
                    </span>
                  </div>

                  <div style={{ fontSize: 24, color: PALETTE.secondary }}>{node.sub}</div>

                  {/* Structured JSON output pills inside Node 03 */}
                  {idx === 2 && frame >= 186 && (
                    <div style={{ display: "flex", gap: 16, marginTop: 4 }}>
                      <span
                        style={{
                          padding: "10px 22px",
                          borderRadius: 14,
                          backgroundColor: PALETTE.inflowBg,
                          color: PALETTE.inflow,
                          fontSize: 23,
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        Inflow · Income · +₹7,000
                      </span>
                      <span
                        style={{
                          padding: "10px 22px",
                          borderRadius: 14,
                          backgroundColor: PALETTE.outflowBg,
                          color: PALETTE.outflow,
                          fontSize: 23,
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        Outflow · Food · -₹3,000
                      </span>
                    </div>
                  )}
                </div>

                {/* Vertical Connector with Traveling Luminous Data Packet */}
                {idx < nodes.length - 1 && (
                  <div
                    style={{
                      height: 36,
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        width: 4,
                        height: "100%",
                        backgroundColor: PALETTE.borderStrong,
                        borderRadius: 99,
                      }}
                    />
                    {packetProgress[idx] > 0 && packetProgress[idx] < 1 && (
                      <div
                        style={{
                          position: "absolute",
                          top: `${packetProgress[idx] * 100}%`,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          backgroundColor: PALETTE.blue,
                          boxShadow: "0 0 20px rgba(0,113,227,0.8)",
                          translate: "0px -8px",
                        }}
                      />
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </StudioBackdrop>
  );
};
