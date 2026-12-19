import React from "react";
import { m as Motion } from "framer-motion";
import { formatINR } from "../../services/ragService";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const formatValue = (val, format) => {
  const num = Number.isFinite(val) ? Math.round(val) : 0;
  if (format === "integer") return num.toLocaleString("en-IN");
  if (format === "percent") return `${num}%`;
  return formatINR(num);
};

function DigitWheel({ digit }) {
  return (
    <span className="fv-odometer__col" aria-hidden="true">
      <Motion.span
        className="fv-odometer__strip"
        initial={{ y: "0%" }}
        animate={{ y: `-${digit * 10}%` }}
        transition={{ type: "spring", stiffness: 220, damping: 26, mass: 0.65 }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="fv-odometer__digit">
            {d}
          </span>
        ))}
      </Motion.span>
    </span>
  );
}
