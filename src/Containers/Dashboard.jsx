import React, { useMemo, useState } from "react";
import { m as Motion } from "framer-motion";
import {
  FiCreditCard,
  FiTrendingDown,
  FiList,
  FiPlus,
  FiRotateCcw,
  FiMic,
} from "react-icons/fi";
import BalanceForecastChart from "../Components/LineChart";
import PieChar from "../Components/PieChar";
import PasswordResetDialog from "../Components/ui/PasswordResetDialog";
import EmptyState from "../Components/ui/EmptyState";
import CategoryIcon from "../Components/ui/CategoryIcon";
import AnimatedNumber from "../Components/ui/AnimatedNumber";
import MagneticButton from "../Components/ui/MagneticButton";
import { LedgerFlowAccent } from "../Components/ui/EditorialVectors";
import { DashboardSkeleton } from "../Components/ui/Skeleton";
import { useFinancialData } from "../context/FinancialDataContext";
import { formatINR } from "../services/ragService";

const Dashboard = () => {
  const {
    loading,
    totalBalance,
    categoryTotals,
    transactions,
    totalIncomeAmount,
    totalSavingsAmount,
    totalExpensesAmount,
    totalSpendingsAmount,
    totalSpendings,
    resetFinancialData,
    userProfile,
    openIntakeSheet,
  } = useFinancialData();

  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetNotice, setResetNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (!q) return true;
      const hay = `${tx.description || ""} ${tx.merchant || ""} ${tx.category || ""} ${tx.type || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [transactions, searchQuery, filterType]);

  const handleVerifiedReset = async () => {
    const ok = await resetFinancialData();
    if (ok) {
      setShowResetDialog(false);
      setResetNotice("Dashboard progress reset to ₹0. Profile details preserved.");
      setTimeout(() => setResetNotice(""), 4500);
    }
    return ok;
  };

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="fv-dash">
      <Motion.div
        className="fv-page-head"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <span className="fv-mono-tag" style={{ color: "var(--system-blue)" }}>
            Atomic Ledger
          </span>
          <h1 className="fv-page-title">Dashboard</h1>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="fv-btn fv-btn--secondary"
            onClick={() => setShowResetDialog(true)}
          >
            <FiRotateCcw size={15} aria-hidden="true" />
            <span>Reset progress</span>
          </button>
          <MagneticButton
            type="button"
            className="fv-btn fv-btn--violet-pill"
            onClick={() => openIntakeSheet("text")}
          >
            <FiPlus size={16} aria-hidden="true" />
            <span>Log entry</span>
          </MagneticButton>
        </div>
      </Motion.div>

      {resetNotice && (
        <div className="fv-alert fv-alert--success" role="status" aria-live="polite">
          {resetNotice}
        </div>
      )}

      <div className="fv-kpi-grid">
        <Motion.div
          className="fv-panel fv-apple-card-kpi fv-vault fv-kpi"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="fv-mono-tag" style={{ color: "var(--ink-meta)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <FiCreditCard size={14} aria-hidden="true" />
            Total balance
          </span>
          <span className="fv-kpi__value fv-display-num">
            <AnimatedNumber value={totalBalance} format="inr" />
          </span>
          <span className="fv-kpi__meta">
            In <AnimatedNumber value={totalIncomeAmount} format="inr" /> · Saved{" "}
            <AnimatedNumber value={totalSavingsAmount} format="inr" />
          </span>
        </Motion.div>

        <Motion.div
          className="fv-ledger-box fv-kpi"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="fv-mono-tag" style={{ color: "var(--ink-meta)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <FiTrendingDown size={14} aria-hidden="true" />
            Total outflow
          </span>
          <span className="fv-kpi__value fv-display-num">
            <AnimatedNumber value={totalSpendings} format="inr" />
          </span>
          <span className="fv-kpi__meta">
            Categorized <AnimatedNumber value={totalExpensesAmount} format="inr" /> · General{" "}
            <AnimatedNumber value={totalSpendingsAmount} format="inr" />
          </span>
        </Motion.div>

        <Motion.div
          className="fv-ledger-box fv-kpi"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="fv-mono-tag" style={{ color: "var(--ink-meta)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <FiList size={14} aria-hidden="true" />
            Entries
          </span>
          <span className="fv-kpi__value fv-display-num">
            <AnimatedNumber value={transactions.length} format="integer" />
          </span>
          <span className="fv-kpi__meta">
            Synced atomically via Speak or Text
          </span>
        </Motion.div>
      </div>

      <LedgerFlowAccent />
