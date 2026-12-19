import React from "react";
import { PALETTE, FONT_UI } from "../theme";

export const GeminiSparkle: React.FC<{ size?: number; idSuffix?: string }> = ({
  size = 26,
  idSuffix = "g1",
}) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
    <defs>
      <linearGradient
        id={`gemini-grad-${idSuffix}`}
        x1="2"
        y1="2"
        x2="26"
        y2="26"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#4285F4" />
        <stop offset="55%" stopColor="#0071E3" />
        <stop offset="100%" stopColor="#1A73E8" />
      </linearGradient>
    </defs>
    <path
      d="M14 2C14.7 9.1 18.9 13.3 26 14C18.9 14.7 14.7 18.9 14 26C13.3 18.9 9.1 14.7 2 14C9.1 13.3 13.3 9.1 14 2Z"
      fill={`url(#gemini-grad-${idSuffix})`}
    />
  </svg>
);

export const GoogleMicroDots: React.FC<{ size?: number }> = ({ size = 8 }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: Math.max(4, Math.round(size * 0.55)),
    }}
  >
    {[PALETTE.gBlue, PALETTE.gRed, PALETTE.gYellow, PALETTE.gGreen].map((c) => (
      <span
        key={c}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          backgroundColor: c,
          display: "inline-block",
        }}
      />
    ))}
  </span>
);

export const FirebaseFlameMark: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M5 17.5L8.2 4.2C8.4 3.4 9.5 3.3 9.9 4L12.6 9.3L5 17.5Z" fill="#FFA000" />
    <path
      d="M5 17.5L12.6 9.3L16.3 6.2C16.9 5.7 17.8 6 18 6.8L19.5 17.5L12.2 21.5L5 17.5Z"
      fill="#FFCA28"
    />
    <path d="M12.2 21.5L19.5 17.5L16.9 8.6L12.2 21.5Z" fill="#F57C00" fillOpacity="0.6" />
  </svg>
);

export const PoweredByGooglePill: React.FC<{
  label?: string;
  compact?: boolean;
}> = ({ label = "Powered by Google Gemini & Firebase", compact = false }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: compact ? 12 : 14,
      padding: compact ? "10px 20px" : "12px 24px",
      borderRadius: 9999,
      backgroundColor: "rgba(255, 255, 255, 0.88)",
      border: `1px solid ${PALETTE.border}`,
      boxShadow: "0 8px 28px rgba(17, 17, 19, 0.05)",
      fontFamily: FONT_UI,
    }}
  >
    <GeminiSparkle size={compact ? 20 : 24} idSuffix={compact ? "pill-c" : "pill"} />
    <span
      style={{
        fontSize: compact ? 20 : 22,
        fontWeight: 600,
        color: PALETTE.ink,
        letterSpacing: "-0.015em",
      }}
    >
      {label}
    </span>
    <GoogleMicroDots size={compact ? 7 : 8} />
  </div>
);
