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
