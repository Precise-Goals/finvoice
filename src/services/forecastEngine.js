/**
 * FinVoice Exact Cash-Flow Forecasting Engine (pure client-side / isomorphic ESM)
 * Runs deterministically in-browser and in Node unit tests without requiring a backend service.
 */

const DAY_MS = 86_400_000;

const toValidTime = (value, fallback) => {
  const t = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(t) ? t : fallback;
};

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const detectRecurringSeries = (transactions, nowMs) => {
  const groups = new Map();
  for (const tx of transactions) {
    const amt = Math.abs(Number(tx?.amount || 0));
    if (!(amt > 0)) continue;
    const isInflow =
      tx.direction === "inflow" ||
      tx.type === "income" ||
      tx.type === "savings" ||
      tx.type === "earnings";
    const key = `${isInflow ? "in" : "out"}:${String(tx.category || tx.type || "general").toLowerCase()}:${String(tx.merchant || tx.description || "")
      .trim()
      .toLowerCase()
      .slice(0, 24)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      time: toValidTime(tx.timestamp || tx.date, nowMs),
      amount: amt,
      signed: isInflow ? amt : -amt,
      label: tx.merchant || tx.description || tx.category || tx.type,
    });
  }

  const recurring = [];
  for (const [, items] of groups.entries()) {
    if (items.length < 2) continue;
    items.sort((a, b) => a.time - b.time);
    const gaps = [];
    for (let i = 1; i < items.length; i += 1) {
      const gapDays = (items[i].time - items[i - 1].time) / DAY_MS;
      if (gapDays >= 5) gaps.push(gapDays);
    }
    if (!gaps.length) continue;
    const avgGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    if (avgGap >= 25 && avgGap <= 35) {
      const avgSigned = items.reduce((s, it) => s + it.signed, 0) / items.length;
      recurring.push({
        label: items[items.length - 1].label,
        cadenceDays: Math.round(avgGap),
        signedAmount: round2(avgSigned),
        nextExpectedMs: items[items.length - 1].time + Math.round(avgGap) * DAY_MS,
      });
    }
  }
  return recurring;
};

/**
 * Compute deterministic exact cash-flow projections with p10 / p50 / p90 quantile bands.
 * @param {Object} input
 * @param {number} input.totalBalance
 * @param {Array} input.transactions
 * @param {Array} input.goals
 * @param {number} input.horizonDays
 * @returns {Object} Exact cash-flow forecast
 */
export const computeCashFlowForecast = ({
  totalBalance = 0,
  transactions = [],
  goals = [],
  horizonDays = 30,
  dailyAdjustment = 0,
  now = new Date(),
} = {}) => {
  const safeHorizon = Math.max(7, Math.min(180, Math.round(Number(horizonDays) || 30)));
  const startBalance = Number(totalBalance) || 0;
  const nowMs = now instanceof Date ? now.getTime() : toValidTime(now, Date.now());
  const validTx = Array.isArray(transactions)
    ? transactions.filter((t) => Number(t?.amount) > 0)
    : [];

  // Aggregate daily net flows over the active history window (minimum 14d, up to 90d)
  const dayBuckets = new Map();
  let minTxMs = nowMs;
  let totalInflow = 0;
  let totalOutflow = 0;

  for (const tx of validTx) {
    const amt = Math.abs(Number(tx.amount || 0));
    const tMs = toValidTime(tx.timestamp || tx.date, nowMs);
    if (tMs < minTxMs) minTxMs = tMs;
    const dayKey = Math.floor(tMs / DAY_MS);
    const isInflow =
      tx.direction === "inflow" ||
      tx.type === "income" ||
      tx.type === "savings" ||
      tx.type === "earnings";
    if (isInflow) totalInflow += amt;
    else totalOutflow += amt;
    dayBuckets.set(dayKey, (dayBuckets.get(dayKey) || 0) + (isInflow ? amt : -amt));
  }

  const spanDays = Math.max(
    14,
    Math.min(90, Math.ceil((nowMs - minTxMs) / DAY_MS) + 1)
  );
  const dailySeries = [];
  const endDayKey = Math.floor(nowMs / DAY_MS);
  for (let i = spanDays - 1; i >= 0; i -= 1) {
    dailySeries.push(dayBuckets.get(endDayKey - i) || 0);
  }

  // EWMA velocity (alpha = 0.15) balanced with long-run mean net flow
  const meanDailyNet = dailySeries.reduce((s, v) => s + v, 0) / dailySeries.length;
  const alpha = 0.15;
  let ewma = dailySeries[0] ?? 0;
  for (let i = 1; i < dailySeries.length; i += 1) {
    ewma = alpha * dailySeries[i] + (1 - alpha) * ewma;
  }
  const blendedDailyNet = validTx.length ? 0.6 * meanDailyNet + 0.4 * ewma : 0;
  const effectiveDailyNet = blendedDailyNet + (Number(dailyAdjustment) || 0);

  // Sample std deviation for uncertainty cone (z = 1.2816 for p10/p90)
  const variance =
    dailySeries.length > 1
      ? dailySeries.reduce((s, v) => s + (v - meanDailyNet) ** 2, 0) /
        (dailySeries.length - 1)
      : 0;
  const baseStd = validTx.length ? Math.sqrt(variance) : 0;
  const dailyStd = Math.max(
    baseStd,
    startBalance * 0.006,
    Math.abs(effectiveDailyNet) * 0.35,
    startBalance > 0 || validTx.length > 0 || dailyAdjustment !== 0 ? 120 : 0
  );
  const Z_90 = 1.2816;

  const avgDailyOutflow = validTx.length ? totalOutflow / spanDays : 0;
  const avgDailyInflow = validTx.length ? totalInflow / spanDays : 0;
  const recurring = detectRecurringSeries(validTx, nowMs);

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const points = [];
  let runwayDays = null;
  for (let d = 0; d <= safeHorizon; d += 1) {
    const dt = new Date(nowMs + d * DAY_MS);
    const label = d === 0 ? "Today" : `${monthNames[dt.getMonth()]} ${dt.getDate()}`;
    const expected = startBalance + effectiveDailyNet * d;
    const spread = dailyStd * Math.sqrt(d) * Z_90 * 0.45;
    const p50 = Math.max(0, round2(expected));
    const p10 = Math.max(0, round2(expected - spread));
    const p90 = Math.max(p50, round2(expected + spread));

    if (runwayDays === null && d > 0 && expected <= 0) {
      runwayDays = d;
    }

    points.push({
      dayOffset: d,
      date: dt.toISOString().slice(0, 10),
      day: label,
      p10,
      p50,
      p90,
      bandRange: [p10, p90],
    });
  }

  // Exact goal ETAs using effective net velocity
  const goalProjections = (Array.isArray(goals) ? goals : []).map((g) => {
    const target = Math.max(1, Number(g?.required || 1));
    const gap = Math.max(0, target - startBalance);
    let etaDays = null;
    let estimatedCompletionDate = null;
    if (gap === 0) {
      etaDays = 0;
      estimatedCompletionDate = new Date(nowMs).toISOString().slice(0, 10);
    } else if (effectiveDailyNet > 0) {
      etaDays = Math.ceil(gap / effectiveDailyNet);
      estimatedCompletionDate = new Date(nowMs + etaDays * DAY_MS)
        .toISOString()
        .slice(0, 10);
    }
    return {
      id: g.id || g.title,
      title: g.title || "Goal",
      target,
      remaining: round2(gap),
      etaDays,
      estimatedCompletionDate,
    };
  });

  const safeDailySpend =
    avgDailyInflow > 0
      ? round2(Math.max(0, avgDailyInflow * 0.8))
      : round2(Math.max(0, startBalance / Math.max(30, safeHorizon)));

  return {
    engine: "finvoice-exact-ewma-v1",
    generatedAt: new Date(nowMs).toISOString(),
    horizonDays: safeHorizon,
    startBalance: round2(startBalance),
    projectedEndBalance: points[points.length - 1]?.p50 ?? round2(startBalance),
    projectedP10: points[points.length - 1]?.p10 ?? round2(startBalance),
    projectedP90: points[points.length - 1]?.p90 ?? round2(startBalance),
    dailyNetVelocity: round2(effectiveDailyNet),
    avgDailyInflow: round2(avgDailyInflow),
    avgDailyOutflow: round2(avgDailyOutflow),
    safeDailySpend,
    runwayDays,
    recurringItems: recurring,
    goalProjections,
    points,
  };
};

/**
 * Compute exact cash-flow forecast locally, calling an external forecasting URL
 * only when explicitly configured with an http(s) VITE_FORECAST_API_URL.
 */
export const fetchCashFlowForecast = async (payload) => {
  const endpoint =
    typeof import.meta !== "undefined" ? import.meta.env?.VITE_FORECAST_API_URL || "" : "";

  if (endpoint.startsWith("http")) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.points)) {
          return { ...data, source: "remote" };
        }
      }
    } catch {
      // Fall back cleanly to exact local calculation
    }
  }

  return {
    ...computeCashFlowForecast(payload),
    source: "local-exact",
  };
};
