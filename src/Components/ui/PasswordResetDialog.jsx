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
