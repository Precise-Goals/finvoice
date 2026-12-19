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
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div style={{ width: "100%", height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={48}
              outerRadius={78}
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
              dataKey="value"
              isAnimationActive={!prefersReducedMotion}
              animationDuration={620}
              animationEasing="ease-out"
            >
              {data.map((entry, idx) => (
                <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(val) => formatINR(val)} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="fv-pie-legend">
        {data.map((entry, idx) => {
          const share = Math.round((entry.value / total) * 100);
          return (
            <div key={entry.name} className="fv-pie-legend__item">
              <span
                className="fv-pie-legend__dot"
                style={{ background: COLORS[idx % COLORS.length] }}
                aria-hidden="true"
              />
              <span className="fv-pie-legend__name">{entry.name}</span>
              <span className="fv-pie-legend__pct">
                <AnimatedNumber value={share} format="percent" />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
