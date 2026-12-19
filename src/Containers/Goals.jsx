import React, { useState, useEffect, useRef } from "react";
import { m as Motion } from "framer-motion";
import { FiPlus, FiX } from "react-icons/fi";
import { useFinancialData } from "../context/FinancialDataContext";
import { computeCashFlowForecast } from "../services/forecastEngine";
import ConfirmDialog from "../Components/ui/ConfirmDialog";
import AnimatedNumber from "../Components/ui/AnimatedNumber";
import MagneticButton from "../Components/ui/MagneticButton";
import { LedgerFlowAccent } from "../Components/ui/EditorialVectors";

const INVESTMENT_TYPES = [
  "Real Estate",
  "Gold",
  "Stocks",
  "Leisure",
  "Education",
  "Others",
];
const PLAN_TYPES = ["Individual", "Joint"];

function InlineGoalTitle({ goal, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(goal.title);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(goal.title);
  }, [goal.title]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = async () => {
    const clean = draft.trim();
    setEditing(false);
    if (clean && clean !== goal.title) {
      await onSave(goal.id, { title: clean });
    } else {
      setDraft(goal.title);
    }
  };

  return (
    <div className="fv-inline-edit">
      <button
        type="button"
        className="fv-inline-edit__display"
        hidden={editing}
        onClick={() => setEditing(true)}
        aria-label={`Rename goal ${goal.title}`}
        style={{ fontSize: "1.25rem", paddingLeft: 0 }}
      >
        {goal.title}
      </button>
      <input
        ref={inputRef}
        type="text"
        className="fv-inline-edit__input"
        hidden={!editing}
        value={draft}
        aria-label="Goal title"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setDraft(goal.title);
            setEditing(false);
          }
        }}
      />
    </div>
  );
}

/**
 * Restored classic FinVoice editorial Goals UI with live sync, zero-shift inline rename,
 * and named destructive delete confirmation.
 */
const Goals = () => {
  const { totalBalance, transactions, goals, addGoal, updateGoal, removeGoal } =
    useFinancialData();

  const [title, setTitle] = useState("");
  const [type, setType] = useState(INVESTMENT_TYPES[0]);
  const [plan, setPlan] = useState(PLAN_TYPES[0]);
  const [required, setRequired] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const forecast = computeCashFlowForecast({
    totalBalance,
    transactions,
    goals,
    horizonDays: 90,
  });

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!title.trim() || !(Number(required) > 0)) {
      setErrorMsg("Enter a goal title and target amount greater than 0.");
      return;
    }
    setSaving(true);
    setErrorMsg("");
    const ok = await addGoal({
      title: title.trim(),
      type,
      plan,
      required: parseFloat(required),
    });
    setSaving(false);
    if (ok) {
      setTitle("");
      setRequired("");
      setType(INVESTMENT_TYPES[0]);
      setPlan(PLAN_TYPES[0]);
      setShowForm(false);
    } else {
      setErrorMsg("Could not save goal. Check your connection and try again.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!goalToDelete) return;
    setDeleting(true);
    await removeGoal(goalToDelete.id);
    setDeleting(false);
    setGoalToDelete(null);
  };

  return (
    <div className="fv-classic-goals fv-enter">
      <section className="fv-goals-hero fv-stagger" style={{ "--i": 0 }}>
        <h1>
          You have <AnimatedNumber value={goals.length} format="integer" /> long-term goals
        </h1>
        <p>
          Long-term goals focus on empowering you to achieve financial
          independence through clear, live-tracked milestones.
        </p>
        <MagneticButton
          type="button"
          className="fv-btn fv-btn--violet-pill"
          onClick={() => {
            setErrorMsg("");
            setShowForm(true);
          }}
        >
          <FiPlus size={18} aria-hidden="true" />
          <span>Add goal</span>
        </MagneticButton>
      </section>

      <LedgerFlowAccent />

      {showForm && (
        <div
          className="fv-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <form
            className="fv-classic-goal-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fv-new-goal-title"
            onSubmit={handleAddGoal}
