import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE, formatInr } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";
import { PhoneMockup } from "../components/PhoneMockup";
import { FirebaseFlameMark } from "../components/GoogleMarks";

export const Scene06Goals: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 24, stiffness: 155 } });
  const barProgress = interpolate(frame, [45, 165], [0.06, 0.42], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const simulatedSaved = 4000 + barProgress * 1200000;

  return (
    <StudioBackdrop chapter="06 · Goals Vault & Firebase Security">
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
        {/* Left — Real Cropped goals.jpeg Inside Studio Phone Frame */}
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
            screen="goals.jpeg"
            width={492}
            rotateYDeg={interpolate(frame, [0, 240], [8, 3], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            rotateXDeg={1.5}
            opacity={enter}
            translateY={interpolate(enter, [0, 1], [68, 0])}
          />
        </div>

        {/* Right — Milestone Projection + Firebase Security Architecture */}
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            flexDirection: "column",
            gap: 34,
            opacity: enter,
            translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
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
            Clear milestones.
            <br />
            Built on Firebase.
          </h2>

          <p
            style={{
              margin: 0,
              fontSize: 31,
              lineHeight: 1.42,
              color: PALETTE.secondary,
              maxWidth: 1100,
            }}
          >
            Track long-term targets in centered modals, edit inline with zero layout shift,
            and keep every rupee protected by Firebase Auth & atomic transactions.
          </p>

          {/* Featured Milestone Simulation Card */}
          <div
            style={{
              padding: "38px 42px",
              borderRadius: 32,
              backgroundColor: PALETTE.surface,
              border: `1px solid ${PALETTE.border}`,
              boxShadow: PALETTE.shadowCard,
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: 38, fontWeight: 700, color: PALETTE.ink }}>
                  BMW 1000RR
                </div>
                <div style={{ fontSize: 22, color: PALETTE.meta, marginTop: 4 }}>
                  Leisure · Individual · Live Forecast ETA Tracked
                </div>
              </div>
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 700,
                  color: PALETTE.blue,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {Math.round(barProgress * 100)}% Projected
              </span>
            </div>

            {/* Smooth Progress Fill */}
            <div
              style={{
                width: "100%",
                height: 22,
                borderRadius: 9999,
                backgroundColor: PALETTE.stone,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${barProgress * 100}%`,
                  height: "100%",
                  borderRadius: 9999,
                  background: `linear-gradient(90deg, ${PALETTE.ink} 0%, ${PALETTE.blue} 100%)`,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 24,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span style={{ color: PALETTE.inkSoft }}>
                Internship Trajectory: {formatInr(simulatedSaved)}
              </span>
              <span style={{ color: PALETTE.meta }}>Target: ₹70,00,000</span>
            </div>
          </div>

          {/* 3 Security & Identity Trust Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22 }}>
            {[
              {
                title: "Firebase Auth",
                sub: "Persistent browserLocalPersistence login & instant avatar sync",
              },
              {
                title: "Atomic RTDB",
                sub: "runTransaction writes keep every chart and goal consistent",
              },
              {
                title: "Verified Reset",
                sub: "Password re-authentication protects dashboard progress resets",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: "26px 28px",
                  borderRadius: 24,
                  backgroundColor: PALETTE.surface,
                  border: `1px solid ${PALETTE.border}`,
                  boxShadow: "0 12px 32px rgba(17,17,19,0.04)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <FirebaseFlameMark size={22} />
                  <span style={{ fontSize: 24, fontWeight: 700, color: PALETTE.ink }}>
                    {item.title}
                  </span>
                </div>
                <span style={{ fontSize: 20, lineHeight: 1.4, color: PALETTE.secondary }}>
                  {item.sub}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudioBackdrop>
  );
};
