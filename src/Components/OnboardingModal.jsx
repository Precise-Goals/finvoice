import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useFinancialData } from "../context/FinancialDataContext";
import IconButton from "./ui/IconButton";

export default function OnboardingModal({ isOpen, onClose }) {
  const { userProfile, saveOnboardingDetails } = useFinancialData();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(1);
  const [initialBalance, setInitialBalance] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [goalType, setGoalType] = useState("Others");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (userProfile?.name && userProfile.name !== "FinVoice User") {
      setName(userProfile.name);
    }
    if (userProfile?.avatar) setAvatar(userProfile.avatar);
    if (userProfile?.initialBalance > 0) {
      setInitialBalance(String(userProfile.initialBalance));
    }
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, userProfile, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const handleFinish = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const ok = await saveOnboardingDetails({
      name: name.trim() || "FinVoice User",
      avatar,
      initialBalance: Number(initialBalance) || 0,
      goal:
        goalTitle.trim() && Number(goalAmount) > 0
          ? {
              title: goalTitle.trim(),
              required: Number(goalAmount),
              type: goalType,
              plan: "Individual",
            }
          : null,
    });
    setSaving(false);
    if (ok) {
      onClose?.();
      navigate("/dashboard");
    } else {
      setError("Could not save setup details. Check your connection and try again.");
    }
  };

  return createPortal(
    <div
      className="fv-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="fv-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fv-onboard-title"
        style={{ width: "min(480px, 100%)" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <div>
            <h2 id="fv-onboard-title" className="fv-dialog__title">
              {step === 1
                ? "Set your profile"
                : step === 2
                ? "Set starting balance"
                : "Set first milestone goal"}
            </h2>
            <p className="fv-fm-label">Step {step} of 3</p>
          </div>
          <IconButton
            icon={<FiX size={18} />}
            label="Close setup wizard"
            shortcut="Esc"
            onClick={onClose}
          />
        </div>

        {error && (
          <div className="fv-alert fv-alert--error" role="alert" style={{ marginBottom: "12px" }}>
            {error}
          </div>
        )}

        <form className="fv-form" onSubmit={handleFinish}>
          {step === 1 && (
            <>
              <div className="fv-field">
                <label htmlFor="onb-name">Display name</label>
                <input
                  id="onb-name"
                  type="text"
                  className="fv-input"
                  placeholder="Aarav Mehta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="fv-field">
                <label>Avatar</label>
                <div className="fv-avatar-grid">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`fv-avatar-choice ${avatar === n ? "is-selected" : ""}`}
                      onClick={() => setAvatar(n)}
                      aria-label={`Select avatar ${n}`}
                    >
                      <img src={`/${n}.png`} alt="" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="fv-field">
              <label htmlFor="onb-balance">Starting balance (INR)</label>
              <input
                id="onb-balance"
                type="number"
                min="0"
                inputMode="numeric"
                className="fv-input"
                placeholder="0"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
              />
            </div>
          )}

          {step === 3 && (
            <>
              <div className="fv-field">
                <label htmlFor="onb-goal">Goal title</label>
                <input
                  id="onb-goal"
                  type="text"
                  className="fv-input"
                  placeholder="Goal name"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                />
              </div>
              <div className="fv-field">
                <label htmlFor="onb-goal-type">Asset category</label>
                <select
                  id="onb-goal-type"
                  className="fv-input"
                  value={goalType}
                  onChange={(e) => setGoalType(e.target.value)}
                >
                  <option value="Others">Others</option>
                  <option value="Gold">Gold</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="Stocks">Stocks</option>
                  <option value="Education">Education</option>
                  <option value="Leisure">Leisure</option>
                </select>
              </div>
              <div className="fv-field">
                <label htmlFor="onb-goal-amt">Target amount (INR)</label>
                <input
                  id="onb-goal-amt"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  className="fv-input"
                  placeholder="Target amount"
                  value={goalAmount}
                  onChange={(e) => setGoalAmount(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="fv-dialog__actions" style={{ marginTop: "8px" }}>
            {step > 1 && (
              <button
                type="button"
                className="fv-btn fv-btn--secondary"
                onClick={() => setStep((s) => s - 1)}
              >
                Go back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                className="fv-btn fv-btn--primary"
                onClick={() => setStep((s) => s + 1)}
              >
                Continue to step {step + 1}
              </button>
            ) : (
              <button
                type="submit"
                className="fv-btn fv-btn--primary"
                aria-busy={saving ? "true" : undefined}
              >
                {saving ? "Saving…" : "Save setup"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
