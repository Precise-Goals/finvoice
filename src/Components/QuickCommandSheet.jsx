import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m as Motion } from "framer-motion";
import { FiX, FiCheck } from "react-icons/fi";
import { parseFinancialInput } from "../services/geminiService";
import { resolveIntent } from "../services/intentResolver";
import { useFinancialData } from "../context/FinancialDataContext";
import { formatINR } from "../services/ragService";
import IconButton from "./ui/IconButton";
import MagneticButton from "./ui/MagneticButton";

/**
 * Minimal 1-Popup Text Entry (no manual entry clutter).
 * Speak with the center mic OR type once and click Save entry.
 */
export default function QuickCommandSheet({ open, onClose }) {
  const { processTransaction, processBatchTransactions } = useFinancialData();
  const [commandText, setCommandText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const inputRef = useRef(null);
  const triggerRef = useRef(null);

  const livePreview = useMemo(() => {
    const clean = commandText.trim();
    if (!clean) return null;
    const local = resolveIntent(clean);
    if (!local?.isTransaction || !(local.amount > 0)) return null;
    return local;
  }, [commandText]);

  useEffect(() => {
    if (!open) return undefined;
    triggerRef.current = document.activeElement;
    setErrorMsg("");
    setSavedNotice("");
    const timer = setTimeout(() => inputRef.current?.focus(), 40);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleSave = async (e) => {
    e.preventDefault();
    const clean = commandText.trim();
    if (!clean) {
      setErrorMsg("Enter a sentence with an amount, like Spent 450 on dinner.");
      return;
    }

    setBusy(true);
    setErrorMsg("");
    setSavedNotice("");

    try {
      // Instant optimistic fast-path when intent is clear single transaction
      if (livePreview && (livePreview.confidence ?? 0) >= 0.9 && !/\band\b|,/i.test(clean)) {
        const ok = await processTransaction(
          {
            type: livePreview.type,
            direction: livePreview.direction,
            category: livePreview.category,
            amount: livePreview.amount,
            description: livePreview.description || clean,
            confidence: livePreview.confidence,
          },
          clean,
          "auto",
          "text"
        );
        if (ok) {
          const cat = livePreview.category || livePreview.type;
          setSavedNotice(`Saved ${formatINR(livePreview.amount)} · ${cat}`);
          setCommandText("");
          setTimeout(() => onClose?.(), 420);
        } else {
          setErrorMsg("Could not save entry. Try again.");
        }
        setBusy(false);
        return;
      }

      const result = await parseFinancialInput({ text: clean, source: "text" });
      if (result?.isTransaction && result.transactions.length > 0) {
        const ok = await processBatchTransactions(result.transactions, "text");
        if (ok) {
          const first = result.transactions[0];
          const label =
            result.transactions.length === 1
              ? `Saved ${formatINR(first.amount)} · ${first.category || first.type}`
              : `Saved ${result.transactions.length} entries`;
          setSavedNotice(label);
          setCommandText("");
          setTimeout(() => onClose?.(), 420);
        } else {
          setErrorMsg("Could not save entries. Try again.");
        }
      } else {
        setErrorMsg("Include an INR amount like 450 or 50k.");
      }
    } catch {
      setErrorMsg("Parser unavailable right now. Include a clear amount and retry.");
    } finally {
      setBusy(false);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <Motion.div
          className="fv-overlay"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) onClose?.();
          }}
        >
          <Motion.div
            className="fv-quick-popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fv-cmd-title"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
              <h2 id="fv-cmd-title" className="fv-dialog__title" style={{ marginBottom: 0 }}>
                Log entry
              </h2>
              <IconButton
                icon={<FiX size={18} />}
                label="Close popup"
                shortcut="Esc"
                onClick={onClose}
              />
            </div>

            <form className="fv-form" onSubmit={handleSave} noValidate>
              <div className="fv-field">
                <label htmlFor="fv-quick-entry">What happened?</label>
                <input
                  ref={inputRef}
                  id="fv-quick-entry"
                  type="text"
                  className="fv-input"
                  placeholder="Spent 450 on dinner or Earned 50k salary"
                  value={commandText}
                  onChange={(e) => {
                    setCommandText(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                />
              </div>

              {livePreview && (
                <div
                  className={`fv-quick-preview ${
                    livePreview.direction === "inflow" ? "is-inflow" : "is-outflow"
                  }`}
                >
                  <span>
                    {String(livePreview.type || "expense").charAt(0).toUpperCase() +
                      String(livePreview.type || "expense").slice(1)}
                  </span>
                  {livePreview.category && (
                    <>
                      <span>·</span>
                      <span>
                        {livePreview.category.charAt(0).toUpperCase() +
                          livePreview.category.slice(1)}
                      </span>
                    </>
                  )}
                  <span>·</span>
                  <span>
                    {livePreview.direction === "inflow" ? "+" : "-"}
                    {formatINR(livePreview.amount)}
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="fv-alert fv-alert--error" role="alert">
                  {errorMsg}
                </div>
              )}

              {savedNotice && (
                <div className="fv-alert fv-alert--success" role="status" aria-live="polite">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <FiCheck size={16} aria-hidden="true" />
                    {savedNotice}
                  </span>
                </div>
              )}

              <MagneticButton
                type="submit"
                className="fv-btn fv-btn--violet-pill fv-btn--full"
                aria-busy={busy ? "true" : undefined}
                disabled={busy}
              >
                {busy ? "Saving…" : "Save entry"}
              </MagneticButton>
            </form>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
