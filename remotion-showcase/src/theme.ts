import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";

export const { fontFamily: FONT_UI } = loadJakarta("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const PALETTE = {
  canvas: "#F5F5F7",
  surface: "#FFFFFF",
  stone: "#EBEBED",
  ink: "#111113",
  inkSoft: "#1D1D1F",
  secondary: "#6E6E73",
  meta: "#86868B",
  border: "rgba(17, 17, 19, 0.08)",
  borderStrong: "rgba(17, 17, 19, 0.14)",
  blue: "#0071E3",
  blueSoft: "rgba(0, 113, 227, 0.10)",
  blueRing: "rgba(0, 113, 227, 0.22)",
  gBlue: "#4285F4",
  gRed: "#EA4335",
  gYellow: "#FBBC05",
  gGreen: "#34A853",
  inflow: "#15803D",
  inflowBg: "#ECFDF5",
  outflow: "#DC2626",
  outflowBg: "#FEF2F2",
  shadowCard: "0 24px 64px rgba(17, 17, 19, 0.07), 0 2px 8px rgba(17, 17, 19, 0.04)",
  shadowPhone:
    "0 44px 100px rgba(17, 17, 19, 0.18), 0 12px 32px rgba(17, 17, 19, 0.10)",
};

export const formatInr = (value: number): string => {
  const abs = Math.round(Math.abs(value));
  return `${value < 0 ? "-" : ""}₹${abs.toLocaleString("en-IN")}`;
};
