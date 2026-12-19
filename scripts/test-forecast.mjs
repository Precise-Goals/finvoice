import assert from "node:assert/strict";
import { computeCashFlowForecast } from "../src/services/forecastEngine.js";

const now = new Date("2026-12-19T00:00:00.000Z");
const tx = [
  { type: "income", direction: "inflow", amount: 50000, description: "Salary", timestamp: "2026-11-01T00:00:00Z" },
  { type: "income", direction: "inflow", amount: 50000, description: "Salary", timestamp: "2026-12-01T00:00:00Z" },
  { type: "expense", direction: "outflow", category: "food", amount: 1200, description: "Groceries", timestamp: "2026-12-05T00:00:00Z" },
  { type: "expense", direction: "outflow", category: "utilities", amount: 3000, description: "WiFi Bill", timestamp: "2026-12-10T00:00:00Z" },
];
const goals = [{ id: "g1", title: "Emergency Fund", required: 120000 }];

const res = computeCashFlowForecast({
  totalBalance: 75000,
  transactions: tx,
  goals,
  horizonDays: 30,
  now,
});

assert.equal(res.points.length, 31, "Expected 31 daily points (day 0..30)");
assert.equal(res.startBalance, 75000);
assert.ok(res.dailyNetVelocity > 0, "Expected positive net velocity");
assert.ok(res.safeDailySpend > 0, "Expected positive safe daily spend");
assert.equal(res.recurringItems.length, 1, "Expected recurring salary detected");

for (const pt of res.points) {
  assert.ok(pt.p10 <= pt.p50 && pt.p50 <= pt.p90, `Invalid quantile ordering on ${pt.date}`);
}

assert.equal(res.goalProjections.length, 1);
assert.equal(res.goalProjections[0].remaining, 45000);
assert.ok(res.goalProjections[0].etaDays > 0, "Expected positive goal ETA");

// Burn-rate runway test
const burn = computeCashFlowForecast({
  totalBalance: 5000,
  transactions: [
    { type: "expense", direction: "outflow", category: "food", amount: 10000, timestamp: "2026-12-15T00:00:00Z" },
  ],
  horizonDays: 30,
  now,
});
assert.ok(burn.dailyNetVelocity < 0, "Expected negative velocity");
assert.ok(burn.runwayDays !== null && burn.runwayDays > 0, "Expected finite runway days");

console.log("PASS: test-forecast.mjs (EWMA, p10/p50/p90 bands, recurring detection, goal ETA, runway)");
