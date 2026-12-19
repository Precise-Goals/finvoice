import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE, formatInr } from "../theme";
import { StudioBackdrop } from "../components/StudioBackdrop";

export const Scene04Forecast: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stageIn = spring({ frame, fps, config: { damping: 24, stiffness: 150 } });

  // History -> Forecast pill slide (f36 -> f68)
  const forecastMode = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 28, stiffness: 260 },
  });

  // 30D -> 90D switch (f138 -> f162)
  const horizon90 = spring({
    frame: Math.max(0, frame - 138),
    fps,
    config: { damping: 28, stiffness: 260 },
  });

  // Daily adjustment slider glide: 0 -> +500/day (f182 -> f300)
  const dailyBoost = interpolate(frame, [182, 300], [0, 500], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Forecast curve & cone reveal progress (f56 -> f140)
  const coneReveal = interpolate(frame, [56, 145], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Live computed telemetry values driven by dailyBoost + horizon
  const projected30 = 16343 + dailyBoost * 30;
  const projected90 = 41200 + dailyBoost * 90;
  const safeDaily = 400 + dailyBoost;
  const netVelocity = 411 + dailyBoost;

  // Dynamic SVG coordinate generator for History (x: 80..680) + Forecast p10/p50/p90 (x: 680..2040)
  const liftPx = interpolate(dailyBoost, [0, 500], [0, 82]);
  const horizonLift = interpolate(horizon90, [0, 1], [0, 44]);

  const yNow = 356; // ₹4,000
  const yMid = 282 - horizonLift * 0.55 - liftPx * 0.5;
  const yEndP50 = 224 - horizonLift - liftPx;
  const yEndP90 = Math.max(44, yEndP50 - 66);
  const yEndP10 = Math.min(410, yEndP50 + 70);

  const historyPath = `M 80 415 C 240 415, 340 278, 480 286 C 565 292, 620 335, 680 ${yNow}`;
  const medianPath = `M 680 ${yNow} C 1020 ${yNow - 38}, 1480 ${yMid}, 2040 ${yEndP50}`;
  const conePath = `M 680 ${yNow} C 1020 ${yNow - 68}, 1480 ${yMid - 46}, 2040 ${yEndP90} L 2040 ${yEndP10} C 1480 ${yMid + 48}, 1020 ${yNow - 6}, 680 ${yNow} Z`;

  return (
    <StudioBackdrop chapter="04 · Exact Client-Side Cash-Flow Forecast">
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "142px 128px 76px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 32,
          opacity: stageIn,
          translate: `0px ${interpolate(stageIn, [0, 1], [34, 0])}px`,
        }}
      >
        {/* Scene Header + Interactive Controls */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 82,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                lineHeight: 1.04,
                color: PALETTE.ink,
              }}
            >
              Interactive 90-day forecast.
            </h2>
            <span style={{ fontSize: 30, color: PALETTE.secondary }}>
              Deterministic EWMA velocity + recurring bill detection with p10–p90 confidence cones.
            </span>
          </div>

          {/* Segmented Mode & Horizon Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* History / Forecast morphing segmented track */}
            <div
              style={{
                position: "relative",
                display: "flex",
                padding: 8,
                borderRadius: 9999,
                backgroundColor: PALETTE.stone,
                width: 344,
                height: 68,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  left: 8,
                  width: 164,
                  height: 52,
                  borderRadius: 9999,
                  backgroundColor: PALETTE.surface,
                  boxShadow: "0 4px 12px rgba(17,17,19,0.08)",
                  translate: `${forecastMode * 164}px 0px`,
                }}
              />
              <span
                style={{
                  flex: 1,
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 23,
                  fontWeight: 600,
                  color: forecastMode < 0.5 ? PALETTE.ink : PALETTE.secondary,
                }}
              >
                History
              </span>
              <span
                style={{
                  flex: 1,
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 23,
                  fontWeight: 600,
                  color: forecastMode >= 0.5 ? PALETTE.blue : PALETTE.secondary,
                }}
              >
                Forecast
              </span>
            </div>

            {/* 30D / 90D pill */}
            <div
              style={{
                position: "relative",
                display: "flex",
                padding: 8,
                borderRadius: 9999,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.border}`,
                width: 224,
                height: 68,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  left: 8,
                  width: 104,
                  height: 52,
                  borderRadius: 9999,
                  backgroundColor: PALETTE.blueSoft,
                  translate: `${horizon90 * 104}px 0px`,
                }}
              />
              <span
                style={{
                  flex: 1,
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 700,
                  color: horizon90 < 0.5 ? PALETTE.blue : PALETTE.secondary,
                }}
              >
                30D
              </span>
              <span
                style={{
                  flex: 1,
                  zIndex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 700,
                  color: horizon90 >= 0.5 ? PALETTE.blue : PALETTE.secondary,
                }}
              >
                90D
              </span>
            </div>
          </div>
        </div>

        {/* Monumental White Squircle Chart Stage */}
        <div
          style={{
            flex: 1,
            padding: "40px 48px 36px",
            borderRadius: 38,
            backgroundColor: PALETTE.surface,
            border: `1px solid ${PALETTE.border}`,
            boxShadow: PALETTE.shadowCard,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* SVG Chart Area */}
          <div style={{ position: "relative", width: "100%", height: 500 }}>
            <svg width="100%" height="100%" viewBox="0 0 2120 460">
              <defs>
                <linearGradient id="coneGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PALETTE.blue} stopOpacity="0.24" />
                  <stop offset="100%" stopColor={PALETTE.blue} stopOpacity="0.04" />
                </linearGradient>
                <clipPath id="forecastClip">
                  <rect x="680" y="0" width={1400 * coneReveal} height="460" />
                </clipPath>
              </defs>

              {/* Subtle Horizontal Hairlines */}
              {[90, 195, 300, 415].map((y, idx) => (
                <g key={y}>
                  <line
                    x1={80}
                    y1={y}
                    x2={2040}
                    y2={y}
                    stroke="rgba(17,17,19,0.06)"
                    strokeWidth={2}
                    strokeDasharray={idx < 3 ? "8 10" : undefined}
                  />
                  <text
                    x={16}
                    y={y + 8}
                    fill={PALETTE.meta}
                    fontSize={22}
                    fontWeight={500}
                  >
                    {["₹75k", "₹45k", "₹15k", "₹0"][idx]}
                  </text>
                </g>
              ))}

              {/* Vertical "Now" divider */}
              <line
                x1={680}
                y1={42}
                x2={680}
                y2={425}
                stroke="rgba(17,17,19,0.16)"
                strokeWidth={2}
                strokeDasharray="6 6"
              />
              <text x={656} y={452} fill={PALETTE.ink} fontSize={22} fontWeight={700}>
                Now
              </text>
              <text x={1975} y={452} fill={PALETTE.blue} fontSize={22} fontWeight={700}>
                {horizon90 >= 0.5 ? "+90D" : "+30D"}
              </text>

              {/* Historical Space-Black Curve */}
              <path
                d={historyPath}
                fill="none"
                stroke={PALETTE.ink}
                strokeWidth={6}
                strokeLinecap="round"
              />

              {/* Apple System Blue p10-p90 Cone + p50 Median Trajectory */}
              <g clipPath="url(#forecastClip)">
                <path d={conePath} fill="url(#coneGrad)" />
                <path
                  d={medianPath}
                  fill="none"
                  stroke={PALETTE.blue}
                  strokeWidth={6.5}
                  strokeLinecap="round"
                />
                {/* Projected Endpoint Marker */}
                <circle
                  cx={2040}
                  cy={yEndP50}
                  r={12}
                  fill={PALETTE.blue}
                  stroke="#FFFFFF"
                  strokeWidth={4}
                />
              </g>

              {/* Now Marker */}
              <circle cx={680} cy={yNow} r={10} fill={PALETTE.ink} stroke="#FFFFFF" strokeWidth={4} />
            </svg>

            {/* Floating p50 Endpoint Callout Pill */}
            {coneReveal > 0.7 && (
              <div
                style={{
                  position: "absolute",
                  right: 112,
                  top: Math.max(4, yEndP50 - 94),
                  padding: "12px 26px",
                  borderRadius: 9999,
                  backgroundColor: PALETTE.blue,
                  color: "#FFFFFF",
                  fontSize: 25,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  boxShadow: "0 14px 32px rgba(0, 113, 227, 0.30)",
                  opacity: interpolate(coneReveal, [0.7, 1], [0, 1]),
                }}
              >
                Median {horizon90 >= 0.5 ? "90D" : "30D"} ·{" "}
                {formatInr(horizon90 >= 0.5 ? projected90 : projected30)}
              </div>
            )}
          </div>

          {/* Interactive Daily Adjustment Slider + Live Telemetry Grid */}
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            {/* Slider Row */}
            <div
              style={{
                padding: "20px 30px",
                borderRadius: 22,
                backgroundColor: PALETTE.canvas,
                border: `1px solid ${PALETTE.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 40,
              }}
            >
              <span style={{ fontSize: 24, fontWeight: 600, color: PALETTE.ink }}>
                Daily savings adjustment (what-if simulation)
              </span>

              <div style={{ display: "flex", alignItems: "center", gap: 28, flex: 1, maxWidth: 880 }}>
                <div
                  style={{
                    flex: 1,
                    height: 12,
                    borderRadius: 9999,
                    backgroundColor: PALETTE.stone,
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: `${50 + (dailyBoost / 500) * 35}%`,
                      height: "100%",
                      borderRadius: 9999,
                      backgroundColor: PALETTE.blue,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: `${50 + (dailyBoost / 500) * 35}%`,
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      backgroundColor: PALETTE.ink,
                      border: "4px solid #FFFFFF",
                      boxShadow: "0 6px 18px rgba(17,17,19,0.28)",
                      translate: "-17px -17px",
                    }}
                  />
                </div>
                <span
                  style={{
                    minWidth: 190,
                    textAlign: "right",
                    fontSize: 28,
                    fontWeight: 700,
                    color: dailyBoost > 5 ? PALETTE.blue : PALETTE.ink,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  +{formatInr(dailyBoost)}/day
                </span>
              </div>
            </div>

            {/* 4 Telemetry Metrics (matching real dash.jpeg metrics!) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 20,
              }}
            >
              {[
                { label: "Projected 30D", val: formatInr(projected30), color: PALETTE.ink },
                { label: "Safe daily spend", val: formatInr(safeDaily), color: PALETTE.ink },
                { label: "Net velocity", val: `+${formatInr(netVelocity)}/day`, color: PALETTE.inflow },
                { label: "Cash runway", val: "Stable · p10–p90", color: PALETTE.blue },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    padding: "22px 28px",
                    borderRadius: 22,
                    backgroundColor: PALETTE.canvas,
                    border: `1px solid ${PALETTE.border}`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 21, fontWeight: 500, color: PALETTE.meta }}>
                    {m.label}
                  </span>
                  <span
                    style={{
                      fontSize: 34,
                      fontWeight: 700,
                      color: m.color,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {m.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StudioBackdrop>
  );
};
