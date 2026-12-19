import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { formatInr } from "../theme";

interface OdometerValueProps {
  from: number;
  to: number;
  startFrame: number;
  endFrame: number;
  prefix?: string;
  style?: React.CSSProperties;
}

export const OdometerValue: React.FC<OdometerValueProps> = ({
  from,
  to,
  startFrame,
  endFrame,
  prefix = "",
  style,
}) => {
  const frame = useCurrentFrame();
  const val = interpolate(frame, [startFrame, endFrame], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <span
      style={{
        fontVariantNumeric: "tabular-nums",
        letterSpacing: "-0.035em",
        ...style,
      }}
    >
      {prefix}
      {formatInr(val)}
    </span>
  );
};
