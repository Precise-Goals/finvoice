import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR } from "../services/ragService";
import AnimatedNumber from "./ui/AnimatedNumber";

const COLORS = [
  "#111113",
  "#0071E3",
  "#34C759",
  "#6E6E73",
  "#5AC8FA",
  "#A1A1A6",
  "#D1D1D6",
];

export default function PieChar({ categoryTotals = {} }) {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const data = Object.entries(categoryTotals)
    .filter(([, value]) => Number(value) > 0)
    .map(([key, value]) => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: Number(value),
    }));

  if (!data.length) {
    return (
      <div
        style={{
          height: 220,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--ink-meta)",
          fontSize: "14px",
          textAlign: "center",
          paddingInline: "12px",
        }}
      >
        Log an expense by voice or text to view category mix.
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;

  return (
