import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONT_UI, PALETTE } from "../theme";
import { PoweredByGooglePill } from "./GoogleMarks";

interface StudioBackdropProps {
  chapter: string;
  showChrome?: boolean;
  children: React.ReactNode;
}

export const StudioBackdrop: React.FC<StudioBackdropProps> = ({
  chapter,
  showChrome = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const gridShift = interpolate(frame, [0, 420], [0, -32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.canvas,
        fontFamily: FONT_UI,
        color: PALETTE.ink,
        overflow: "hidden",
      }}
    >
      {/* Subtle studio top-center radial key light */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(1400px 900px at 50% 8%, rgba(255,255,255,0.92) 0%, rgba(245,245,247,0) 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Fine 1px architectural hairline grid */}
      <div
        style={{
          position: "absolute",
          inset: -64,
          backgroundImage:
            "linear-gradient(to right, rgba(17,17,19,0.032) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,19,0.032) 1px, transparent 1px)",
          backgroundSize: "96px 96px",
          translate: `${gridShift}px ${gridShift * 0.5}px`,
          pointerEvents: "none",
        }}
      />

      {/* Persistent minimal top studio chrome */}
      {showChrome && (
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 112,
            right: 112,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <span
              style={{
                fontSize: 38,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: PALETTE.ink,
              }}
            >
              FinVoice.
            </span>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: 9999,
                backgroundColor: PALETTE.surface,
                border: `1px solid ${PALETTE.border}`,
                fontSize: 21,
                fontWeight: 500,
                color: PALETTE.secondary,
                letterSpacing: "-0.01em",
              }}
            >
              {chapter}
            </span>
          </div>

          <PoweredByGooglePill compact />
        </div>
      )}

      {/* Scene Content */}
      <AbsoluteFill>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
