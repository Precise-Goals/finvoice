import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

/**
 * Named destructive confirmation dialog (Cancel focused by default, Escape closes, focus restored).
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  preservedNote,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement;
    cancelRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (triggerRef.current && typeof triggerRef.current.focus === "function") {
        triggerRef.current.focus();
      }
    };
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fv-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel?.();
      }}
    >
      <div
        className="fv-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="fv-confirm-title"
        aria-describedby="fv-confirm-desc"
      >
        <h3 id="fv-confirm-title" className="fv-dialog__title">
          {title}
        </h3>
        <p id="fv-confirm-desc" className="fv-dialog__body">
          {description}
        </p>
        {preservedNote && (
          <p className="fv-dialog__preserved">{preservedNote}</p>
        )}
        <div className="fv-dialog__actions">
          <button
            ref={cancelRef}
            type="button"
            className="fv-btn fv-btn--secondary"
            onClick={onCancel}
            disabled={busy}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="fv-btn fv-btn--danger"
            onClick={onConfirm}
            aria-busy={busy ? "true" : undefined}
            disabled={busy}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
