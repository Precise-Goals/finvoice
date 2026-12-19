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
