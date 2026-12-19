import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m as Motion } from "framer-motion";
import { FiPlus, FiX } from "react-icons/fi";
import { useFinancialData } from "../context/FinancialDataContext";
import { computeCashFlowForecast } from "../services/forecastEngine";
import ConfirmDialog from "../Components/ui/ConfirmDialog";
import IconButton from "../Components/ui/IconButton";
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

  useEffect(() => {
    if (!showForm) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowForm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm]);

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

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {showForm && (
              <Motion.div
                className="fv-overlay"
                role="presentation"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget && !saving) setShowForm(false);
                }}
              >
                <Motion.form
                  className="fv-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="fv-new-goal-title"
                  initial={{ opacity: 0, y: 12, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  onSubmit={handleAddGoal}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <h2 id="fv-new-goal-title" className="fv-dialog__title" style={{ marginBottom: 0 }}>
                      Add new goal
                    </h2>
                    <IconButton
                      icon={<FiX size={18} />}
                      label="Close"
                      shortcut="Esc"
                      onClick={() => setShowForm(false)}
                    />
                  </div>

                  {errorMsg && (
                    <div className="fv-alert fv-alert--error" role="alert" style={{ marginBottom: "12px" }}>
                      {errorMsg}
                    </div>
                  )}

                  <div className="fv-form">
                    <div className="fv-field">
                      <label htmlFor="cg-title">Goal title</label>
                      <input
                        id="cg-title"
                        type="text"
                        className="fv-input"
                        placeholder="House downpayment, 50g Gold"
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          if (errorMsg) setErrorMsg("");
                        }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div className="fv-field">
                        <label htmlFor="cg-type">Asset type</label>
                        <select
                          id="cg-type"
                          className="fv-input"
                          value={type}
                          onChange={(e) => setType(e.target.value)}
                        >
                          {INVESTMENT_TYPES.map((inv) => (
                            <option key={inv} value={inv}>
                              {inv}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="fv-field">
                        <label htmlFor="cg-plan">Plan</label>
                        <select
                          id="cg-plan"
                          className="fv-input"
                          value={plan}
                          onChange={(e) => setPlan(e.target.value)}
                        >
                          {PLAN_TYPES.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="fv-field">
                      <label htmlFor="cg-req">Target amount (₹)</label>
                      <input
                        id="cg-req"
                        type="number"
                        min="1"
                        inputMode="numeric"
                        className="fv-input"
                        placeholder="100000"
                        value={required}
                        onChange={(e) => {
                          setRequired(e.target.value);
                          if (errorMsg) setErrorMsg("");
                        }}
                      />
                    </div>

                    <div className="fv-dialog__actions" style={{ marginTop: "4px" }}>
                      <button
                        type="button"
                        className="fv-btn fv-btn--secondary"
                        disabled={saving}
                        onClick={() => setShowForm(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="fv-btn fv-btn--ink"
                        aria-busy={saving ? "true" : undefined}
                        disabled={saving}
                      >
                        {saving ? "Saving…" : "Save goal"}
                      </button>
                    </div>
                  </div>
                </Motion.form>
              </Motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <div className="fv-classic-goal-grid">
        {goals.map((goal, idx) => {
          const progress = Math.min(
            100,
            Math.max(0, Math.round((totalBalance / goal.required) * 100))
          );
          const proj = forecast.goalProjections.find((p) => p.id === goal.id);

          return (
            <Motion.article
              key={goal.id}
              className="fv-classic-goal-card fv-vault"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2), ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                type="button"
                className="fv-classic-remove"
                aria-label={`Delete goal ${goal.title}`}
                onClick={() => setGoalToDelete(goal)}
              >
                <FiX size={16} aria-hidden="true" />
              </button>

              <div style={{ width: "calc(100% - 48px)" }}>
                <InlineGoalTitle goal={goal} onSave={updateGoal} />
              </div>

              <div className="fv-classic-inv">
                <span>{goal.type}</span>
                <span aria-hidden="true">•</span>
                <span>{goal.plan}</span>
                {proj?.estimatedCompletionDate && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span>Est. {proj.estimatedCompletionDate}</span>
                  </>
                )}
              </div>

              <div
                className="fv-classic-progress"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${goal.title} funded progress`}
              >
                <div
                  className={`fv-classic-progress__fill ${progress >= 100 ? "is-done" : ""}`}
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>

              <div className="fv-classic-foot">
                <span>
                  Current: <AnimatedNumber value={totalBalance} format="inr" /> / Target:{" "}
                  <AnimatedNumber value={goal.required} format="inr" />
                </span>
                <span style={{ color: progress >= 100 ? "#059669" : "var(--accent)" }}>
                  <AnimatedNumber value={progress} format="percent" suffix=" Funded" />
                </span>
              </div>
            </Motion.article>
          );
        })}
      </div>

      {goals.length === 0 && (
        <div className="fv-classic-goal-card" style={{ textAlign: "center", alignItems: "center" }}>
          <p style={{ color: "#475569", fontSize: "14px" }}>
            No long-term goals yet. Add your first milestone to track live progress.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(goalToDelete)}
        title={`Delete goal "${goalToDelete?.title || ""}"?`}
        description="This removes the milestone from your list. Your balance and transactions remain intact."
        confirmLabel="Delete goal"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setGoalToDelete(null)}
      />
    </div>
  );
};

export default Goals;
