import React, { useMemo, useState } from "react";
import { m as Motion } from "framer-motion";
import {
  AreaChart,
  Area,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useFinancialData } from "../context/FinancialDataContext";
import { formatINR } from "../services/ragService";
import { computeCashFlowForecast } from "../services/forecastEngine";
import AnimatedNumber from "./ui/AnimatedNumber";

const formatTick = (val) => {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (Math.abs(n) >= 1000) return `₹${(n / 1000).toFixed(0)}k`;
  return `₹${Math.round(n)}`;
};

const ChartTooltip = ({ active, payload, label, mode }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div
      style={{
        backgroundColor: "#FFFFFF",
        color: "#1D1D1F",
        padding: "10px 12px",
        borderRadius: "10px",
        fontSize: "12px",
        border: "1px solid rgba(0, 0, 0, 0.1)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.08)",
      }}
    >
      <div className="fv-mono-tag" style={{ color: "#86868B", marginBottom: "4px" }}>
        {label}
      </div>
      {mode === "history" ? (
        <>
          <div style={{ fontWeight: 600, fontSize: "14px" }}>
            {formatINR(item.balance)}
          </div>
          {item.label && (
            <div style={{ color: "#6E6E73", marginTop: "2px" }}>{item.label}</div>
          )}
        </>
      ) : (
        <>
          <div style={{ fontWeight: 600, fontSize: "14px" }}>
            Median {formatINR(item.p50)}
          </div>
          <div style={{ color: "#6E6E73", marginTop: "2px" }}>
            p10–p90: {formatINR(item.p10)} – {formatINR(item.p90)}
          </div>
        </>
      )}
    </div>
  );
};

export default function BalanceForecastChart() {
  const { totalBalance, transactions, goals } = useFinancialData();
  const [mode, setMode] = useState("history");
  const [horizonDays, setHorizonDays] = useState(30);
  const [dailyAdjustment, setDailyAdjustment] = useState(0);

  const forecast = useMemo(
    () =>
      computeCashFlowForecast({
        totalBalance,
        transactions,
        goals,
        horizonDays,
        dailyAdjustment,
      }),
    [totalBalance, transactions, goals, horizonDays, dailyAdjustment]
  );

  const historyData = useMemo(() => {
    const now = new Date();
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    if (!transactions.length) {
      return [
        { day: `${months[now.getMonth()]} 1`, balance: totalBalance, label: "Starting balance" },
        { day: "Today", balance: totalBalance, label: "Current live balance" },
      ];
    }
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.timestamp || a.date || 0) - new Date(b.timestamp || b.date || 0)
    );
    const net = sorted.reduce((sum, tx) => {
      const amt = Number(tx.amount || 0);
      const isIn =
        tx.direction === "inflow" ||
        tx.type === "income" ||
        tx.type === "savings" ||
        tx.type === "earnings";
      return isIn ? sum + amt : sum - amt;
    }, 0);
    let running = Math.max(0, totalBalance - net);
    const pts = [{ day: "Start", balance: Math.round(running), label: "Baseline" }];
    for (const tx of sorted) {
      const amt = Number(tx.amount || 0);
      const isIn =
        tx.direction === "inflow" ||
        tx.type === "income" ||
        tx.type === "savings" ||
        tx.type === "earnings";
      running = isIn ? running + amt : Math.max(0, running - amt);
      const d = new Date(tx.timestamp || tx.date || now);
      pts.push({
        day: `${months[d.getMonth()]} ${d.getDate()}`,
        balance: Math.round(running),
        label: `${isIn ? "+" : "-"}${formatINR(amt)} · ${tx.description || tx.category || tx.type}`,
      });
    }
    if (pts[pts.length - 1]?.balance !== totalBalance) {
      pts.push({ day: "Now", balance: totalBalance, label: "Live balance" });
    }
    return pts;
  }, [totalBalance, transactions]);

  const yDomain = useMemo(() => {
    const vals =
      mode === "history"
        ? historyData.map((p) => p.balance)
        : forecast.points.flatMap((p) => [p.p10, p.p90]);
    const min = Math.min(...vals, 0);
    const max = Math.max(...vals, 100);
    const pad = Math.max(50, (max - min) * 0.14);
    return [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)];
  }, [mode, historyData, forecast.points]);

  return (
    <div>
      <div className="fv-chart-toolbar">
        <div>
          <h2 className="fv-section-title">
            {mode === "history" ? "Balance trajectory" : `${horizonDays}-day projection`}
          </h2>
          <span className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
            {mode === "history"
              ? `${transactions.length} ledger entr${transactions.length === 1 ? "y" : "ies"}`
              : `EWMA · p10–p90 confidence band`}
          </span>
        </div>

        <div className="fv-segmented" style={{ width: "216px" }} role="tablist" aria-label="Chart mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "history"}
            className={`fv-segmented__btn ${mode === "history" ? "is-active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setMode("history");
            }}
          >
            {mode === "history" && (
              <Motion.span
                layoutId="fv-chart-mode-pill"
                className="fv-segmented__pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="fv-segmented__label">History</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "forecast"}
            className={`fv-segmented__btn ${mode === "forecast" ? "is-active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setMode("forecast");
            }}
          >
            {mode === "forecast" && (
              <Motion.span
                layoutId="fv-chart-mode-pill"
                className="fv-segmented__pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="fv-segmented__label">Forecast</span>
          </button>
        </div>
      </div>

      {mode === "forecast" && (
        <Motion.div
          className="fv-fc-controls"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="fv-horizon-group" role="group" aria-label="Forecast horizon">
            {[30, 60, 90].map((d) => (
              <button
                key={d}
                type="button"
                className={`fv-horizon-btn ${horizonDays === d ? "is-active" : ""}`}
                onClick={() => setHorizonDays(d)}
              >
                {horizonDays === d && (
                  <Motion.span
                    layoutId="fv-horizon-pill"
                    className="fv-horizon-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span>{d}D</span>
              </button>
            ))}
          </div>

          <div className="fv-slider-wrap">
            <label htmlFor="fv-fc-adj" className="fv-mono-tag" style={{ color: "var(--ink-secondary)" }}>
              Daily {dailyAdjustment >= 0 ? "+" : ""}
              {formatINR(dailyAdjustment)}
            </label>
            <input
              id="fv-fc-adj"
              type="range"
              min={-2000}
              max={2000}
              step={100}
              value={dailyAdjustment}
              onChange={(e) => setDailyAdjustment(Number(e.target.value))}
            />
            {dailyAdjustment !== 0 && (
              <button
                type="button"
                className="fv-link-btn fv-mono-tag"
                onClick={() => setDailyAdjustment(0)}
              >
                Reset
              </button>
            )}
          </div>
        </Motion.div>
      )}

      <div style={{ width: "100%", height: "248px" }}>
        <ResponsiveContainer width="100%" height="100%">
          {mode === "history" ? (
            <AreaChart
              key="history-chart"
              data={historyData}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="fvHistoryFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#111113" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#111113" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#86868B", fontSize: 11 }}
              />
              <YAxis
                domain={yDomain}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#86868B", fontSize: 11 }}
                tickFormatter={formatTick}
              />
              <Tooltip content={<ChartTooltip mode="history" />} />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#111113"
                strokeWidth={2.25}
                fill="url(#fvHistoryFill)"
                activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF", fill: "#111113" }}
                animationDuration={500}
                animationEasing="ease-out"
              />
            </AreaChart>
          ) : (
            <ComposedChart
              key={`forecast-${horizonDays}`}
              data={forecast.points}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="fvBlueCone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0071E3" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#0071E3" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                minTickGap={24}
                tick={{ fill: "#86868B", fontSize: 11 }}
              />
              <YAxis
                domain={yDomain}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#86868B", fontSize: 11 }}
                tickFormatter={formatTick}
              />
              <Tooltip content={<ChartTooltip mode="forecast" />} />
              <Area
                type="monotone"
                dataKey="bandRange"
                stroke="none"
                fill="url(#fvBlueCone)"
                animationDuration={450}
              />
              <Line
                type="monotone"
                dataKey="p90"
                stroke="#0071E3"
                strokeOpacity={0.42}
                strokeDasharray="4 4"
                strokeWidth={1.25}
                dot={false}
                animationDuration={450}
              />
              <Line
                type="monotone"
                dataKey="p10"
                stroke="#1D1D1F"
                strokeOpacity={0.28}
                strokeDasharray="4 4"
                strokeWidth={1.25}
                dot={false}
                animationDuration={450}
              />
              <Line
                type="monotone"
                dataKey="p50"
                stroke="#0071E3"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: "#FFFFFF", fill: "#0071E3" }}
                animationDuration={500}
                animationEasing="ease-out"
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {mode === "forecast" && forecast.goalProjections.length > 0 && (
        <div className="fv-goal-eta-row" aria-label="Projected goal completions">
          {forecast.goalProjections.slice(0, 3).map((g) => (
            <span key={g.id} className="fv-goal-eta-tag fv-mono-tag">
              {g.title}:{" "}
              {g.etaDays === 0
                ? "Funded"
                : g.etaDays
                ? `${g.etaDays}D (${g.estimatedCompletionDate})`
                : "Add inflow"}
            </span>
          ))}
        </div>
      )}

      <div className="fv-telemetry-grid">
        <div className="fv-telemetry-cell">
          <div className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
            Projected {horizonDays}D
          </div>
          <div className="fv-fm-val">
            <AnimatedNumber value={forecast.projectedEndBalance} format="inr" />
          </div>
        </div>
        <div className="fv-telemetry-cell">
          <div className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
            Safe daily
          </div>
          <div className="fv-fm-val">
            <AnimatedNumber value={forecast.safeDailySpend} format="inr" />
          </div>
        </div>
        <div className="fv-telemetry-cell">
          <div className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
            Net velocity
          </div>
          <div className={`fv-fm-val fv-amount ${forecast.dailyNetVelocity >= 0 ? "is-inflow" : "is-outflow"}`}>
            <AnimatedNumber
              value={Math.abs(forecast.dailyNetVelocity)}
              format="inr"
              prefix={forecast.dailyNetVelocity >= 0 ? "+" : "-"}
            />
          </div>
        </div>
        <div className="fv-telemetry-cell">
          <div className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
            Runway
          </div>
          <div className="fv-fm-val">
            {forecast.runwayDays ? (
              <AnimatedNumber value={forecast.runwayDays} format="integer" suffix=" days" />
            ) : (
              "Stable"
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
