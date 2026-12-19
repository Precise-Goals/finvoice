import React from "react";

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}) {
  return (
    <section className="fv-empty-state" aria-label={title}>
      {icon && <div className="fv-empty-state__icon" aria-hidden="true">{icon}</div>}
      <h3 className="fv-empty-state__title">{title}</h3>
      <p className="fv-empty-state__desc">{description}</p>
      <div className="fv-empty-state__actions">
        {actionLabel && onAction && (
          <button type="button" className="fv-btn fv-btn--primary" onClick={onAction}>
            {actionLabel}
          </button>
        )}
        {secondaryLabel && onSecondary && (
          <button type="button" className="fv-btn fv-btn--secondary" onClick={onSecondary}>
            {secondaryLabel}
          </button>
        )}
      </div>
    </section>
  );
}
