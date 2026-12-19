import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiArrowLeft, FiCheck } from "react-icons/fi";
import { useFinancialData } from "../context/FinancialDataContext";

/**
 * Dedicated Onboarding Pipeline Route (`/onboarding`).
 * Automatically shown after authentication when `onboardingCompleted === false`.
 */
export default function Onboarding({ onSkipSession }) {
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
    if (userProfile?.name && userProfile.name !== "FinVoice User") {
      setName(userProfile.name);
    }
    if (userProfile?.avatar) setAvatar(userProfile.avatar);
    if (userProfile?.initialBalance > 0) {
      setInitialBalance(String(userProfile.initialBalance));
    }
  }, [userProfile]);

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
      navigate("/dashboard", { replace: true });
    } else {
      setError("Could not save setup details. Check your connection and try again.");
    }
  };

  return (
    <div className="fv-onboard-wrap fv-enter">
      <section className="fv-panel fv-onboard-card" aria-label="Account onboarding">
        <div>
          <h1 className="fv-auth-title">
            {step === 1
              ? "Confirm your profile"
              : step === 2
              ? "Set starting balance"
              : "Add first goal"}
          </h1>
          <p className="fv-auth-sub">
            Step {step} of 3 before entering your dashboard.
          </p>
        </div>

        <div className="fv-step-track" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`fv-step-bar ${i <= step ? "is-active" : ""}`} />
          ))}
        </div>

        {error && (
          <div className="fv-alert fv-alert--error" role="alert">
            {error}
          </div>
        )}

        <form className="fv-form" onSubmit={handleFinish}>
          {step === 1 && (
            <>
              <div className="fv-field">
                <label htmlFor="ob-name">Display name</label>
                <input
                  id="ob-name"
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
              <label htmlFor="ob-balance">Starting balance (INR)</label>
              <input
                id="ob-balance"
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
                <label htmlFor="ob-goal">Goal title</label>
                <input
                  id="ob-goal"
                  type="text"
                  className="fv-input"
                  placeholder="Goal name"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                />
              </div>
              <div className="fv-field">
                <label htmlFor="ob-type">Asset category</label>
                <select
                  id="ob-type"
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
                <label htmlFor="ob-amt">Target amount (INR)</label>
                <input
                  id="ob-amt"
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

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
            <button
              type="button"
              className="fv-link-btn"
              onClick={() => {
                onSkipSession?.();
                navigate("/dashboard");
              }}
            >
              Skip for now
            </button>
            <div style={{ display: "flex", gap: "8px" }}>
              {step > 1 && (
                <button
                  type="button"
                  className="fv-btn fv-btn--secondary"
                  onClick={() => setStep((s) => s - 1)}
                >
                  <FiArrowLeft size={16} aria-hidden="true" />
                  <span>Back</span>
                </button>
              )}
              {step < 3 ? (
                <button
                  type="button"
                  className="fv-btn fv-btn--primary"
                  onClick={() => setStep((s) => s + 1)}
                >
                  <span>Next step</span>
                  <FiArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="fv-btn fv-btn--primary"
                  aria-busy={saving ? "true" : undefined}
                >
                  <FiCheck size={16} aria-hidden="true" />
                  <span>{saving ? "Saving…" : "Finish setup"}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
