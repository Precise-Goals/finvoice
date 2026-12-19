import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { auth } from "../../firebase";

export default function PasswordResetDialog({
  open,
  accountName = "your account",
  onVerifiedReset,
  onCancel,
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const inputRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    triggerRef.current = document.activeElement;
    setPassword("");
    setError("");
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 0);

    const onKeyDown = (e) => {
      if (e.key === "Escape" && !busy) {
        e.preventDefault();
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus?.();
    };
  }, [open, busy, onCancel]);

  if (!open || typeof document === "undefined") return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password) {
      setError("Enter your password to continue.");
      return;
    }

    const user = auth.currentUser;
    if (!user?.email) {
      setError("No password-based email account is signed in right now.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
      const ok = await onVerifiedReset?.();
      if (ok === false) {
        setError("Could not reset dashboard progress. Try again.");
      } else {
        setPassword("");
      }
    } catch {
      setError("Password did not match your account. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fv-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.();
      }}
    >
      <div
        className="fv-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fv-reset-title"
      >
        <h2 id="fv-reset-title" className="fv-dialog__title">
          Reset progress for &ldquo;{accountName}&rdquo;?
        </h2>
        <p className="fv-dialog__body">
          This sets your total balance to ₹0 and clears all recorded transactions across every chart. Your profile and goals remain intact.
        </p>

        <form className="fv-form" onSubmit={handleSubmit} noValidate>
          <div className="fv-field">
            <label htmlFor="fv-reset-password">Confirm account password</label>
            <input
              ref={inputRef}
              id="fv-reset-password"
              type="password"
              autoComplete="current-password"
              className={`fv-input ${error ? "is-invalid" : ""}`}
              placeholder="Enter your password"
              value={password}
              disabled={busy}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
            />
          </div>

          {error && (
            <div className="fv-alert fv-alert--error" role="alert">
              {error}
            </div>
          )}

          <div className="fv-dialog__actions">
            <button
              type="button"
              className="fv-btn fv-btn--secondary"
              disabled={busy}
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="fv-btn fv-btn--danger"
              aria-busy={busy ? "true" : undefined}
              disabled={busy}
            >
              {busy ? "Verifying…" : "Reset progress"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
