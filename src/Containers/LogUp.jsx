import React, { useState } from "react";
import { m as Motion } from "framer-motion";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { ref, update } from "firebase/database";
import { auth, rtdb } from "../firebase";
import { useNavigate } from "react-router-dom";
import { useFinancialData, DEFAULT_CATEGORY_TOTALS } from "../context/FinancialDataContext";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getFriendlyError = (err) => {
  const code = err?.code || "";
  if (
    code === "auth/invalid-credential" ||
    code === "auth/user-not-found" ||
    code === "auth/wrong-password" ||
    code === "auth/invalid-login-credentials"
  ) {
    return "Email or password did not match an account. Switch to Create account or try again.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account already exists for this email. Switch to Sign in instead.";
  }
  if (code === "auth/invalid-email") {
    return "Enter an email address like name@domain.com.";
  }
  if (code === "auth/weak-password") {
    return "Use a password with at least 6 characters.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts right now. Wait a minute and try again.";
  }
  return "Could not complete sign in. Check your connection and try again.";
};

export default function LogUp() {
  const { setIsOnboardingOpen } = useFinancialData();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // login | signup
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [authErrorDetail, setAuthErrorDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const validate = (name, val, nextForm = form) => {
    if (name === "name" && !isLogin && !String(val || "").trim()) {
      return "Enter your full name.";
    }
    if (name === "email") {
      if (!String(val || "").trim() || !EMAIL_RE.test(String(val).trim())) {
        return "Enter an email address like name@domain.com.";
      }
    }
    if (name === "password") {
      if (!val || val.length < 6) return "Enter at least 6 characters.";
    }
    if (name === "confirmPassword" && !isLogin) {
      if (val !== nextForm.password) return "Passwords do not match.";
    }
    return "";
  };

  const handleBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validate(name, form[name]) }));
  };

  const handleFocus = (name) => {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleChange = (name, val) => {
    const next = { ...form, [name]: val };
    setForm(next);
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthErrorDetail("");

    const fieldsToCheck = isLogin
      ? ["email", "password"]
      : ["name", "email", "password", "confirmPassword"];
    const nextTouched = {};
    const nextErrors = {};
    for (const f of fieldsToCheck) {
      nextTouched[f] = true;
      nextErrors[f] = validate(f, form[f]);
    }
    setTouched(nextTouched);
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, form.email.trim(), form.password);
        navigate("/dashboard");
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          form.email.trim(),
          form.password
        );
        await updateProfile(cred.user, {
          displayName: form.name.trim(),
          photoURL: "/1.png",
        });
        await update(ref(rtdb, `users/${cred.user.uid}`), {
          name: form.name.trim(),
          email: form.email.trim(),
          avatar: 1,
          totalBalance: 0,
          initialBalance: 0,
          onboardingCompleted: false,
          categoryTotals: DEFAULT_CATEGORY_TOTALS,
          createdAt: new Date().toISOString(),
        });
        setIsOnboardingOpen(true);
        navigate("/dashboard");
      }
    } catch (err) {
      setAuthError(getFriendlyError(err));
      setAuthErrorDetail(JSON.stringify({ code: err?.code, message: err?.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fv-panel fv-auth-card fv-enter">
        <div>
          <h1 className="fv-auth-title">
            {isLogin ? "Sign in to FinVoice" : "Create your account"}
          </h1>
          <p className="fv-auth-sub">
            Sync balances, goals, and live voice logs with your Firebase workspace.
          </p>
        </div>

        <div className="fv-segmented" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            className={`fv-segmented__btn ${isLogin ? "is-active" : ""}`}
            onClick={() => {
              setMode("login");
              setAuthError("");
              setFieldErrors({});
            }}
          >
            {isLogin && (
              <Motion.span
                layoutId="fv-auth-mode-pill"
                className="fv-segmented__pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="fv-segmented__label">Sign in</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            className={`fv-segmented__btn ${!isLogin ? "is-active" : ""}`}
            onClick={() => {
              setMode("signup");
              setAuthError("");
              setFieldErrors({});
            }}
          >
            {!isLogin && (
              <Motion.span
                layoutId="fv-auth-mode-pill"
                className="fv-segmented__pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="fv-segmented__label">Create account</span>
          </button>
        </div>

        {authError && (
          <div className="fv-alert fv-alert--error" role="alert">
            <p>{authError}</p>
            {authErrorDetail && (
              <button
                type="button"
                className="fv-link-btn"
                onClick={() =>
                  navigator.clipboard?.writeText(authErrorDetail).catch(() => {})
                }
              >
                Copy error details
              </button>
            )}
          </div>
        )}

        <form className="fv-form" onSubmit={handleSubmit} noValidate>
          {!isLogin && (
            <div className="fv-field">
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                className={`fv-input ${touched.name && fieldErrors.name ? "is-invalid" : ""}`}
                placeholder="Aarav Mehta"
                value={form.name}
                onBlur={() => handleBlur("name")}
                onFocus={() => handleFocus("name")}
                onChange={(e) => handleChange("name", e.target.value)}
                aria-invalid={touched.name && fieldErrors.name ? "true" : undefined}
              />
              {touched.name && fieldErrors.name && (
                <p className="fv-field-error" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>
          )}

          <div className="fv-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              className={`fv-input ${touched.email && fieldErrors.email ? "is-invalid" : ""}`}
              placeholder="name@domain.com"
              value={form.email}
              onBlur={() => handleBlur("email")}
              onFocus={() => handleFocus("email")}
              onChange={(e) => handleChange("email", e.target.value)}
              aria-invalid={touched.email && fieldErrors.email ? "true" : undefined}
            />
            {touched.email && fieldErrors.email && (
              <p className="fv-field-error" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="fv-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              className={`fv-input ${touched.password && fieldErrors.password ? "is-invalid" : ""}`}
              placeholder="At least 6 characters"
              value={form.password}
              onBlur={() => handleBlur("password")}
              onFocus={() => handleFocus("password")}
              onChange={(e) => handleChange("password", e.target.value)}
              aria-invalid={touched.password && fieldErrors.password ? "true" : undefined}
            />
            {touched.password && fieldErrors.password && (
              <p className="fv-field-error" role="alert">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {!isLogin && (
            <div className="fv-field">
              <label htmlFor="auth-confirm">Confirm password</label>
              <input
                id="auth-confirm"
                type="password"
                autoComplete="new-password"
                className={`fv-input ${
                  touched.confirmPassword && fieldErrors.confirmPassword ? "is-invalid" : ""
                }`}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onBlur={() => handleBlur("confirmPassword")}
                onFocus={() => handleFocus("confirmPassword")}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                aria-invalid={
                  touched.confirmPassword && fieldErrors.confirmPassword ? "true" : undefined
                }
              />
              {touched.confirmPassword && fieldErrors.confirmPassword && (
                <p className="fv-field-error" role="alert">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            className="fv-btn fv-btn--primary fv-btn--full"
            aria-busy={submitting ? "true" : undefined}
          >
            {submitting
              ? isLogin
                ? "Signing in…"
                : "Creating account…"
              : isLogin
              ? "Sign in"
              : "Create account"}
          </button>
        </form>
    </div>
  );
}
