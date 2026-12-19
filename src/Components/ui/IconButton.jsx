import React, { useId } from "react";

/**
 * Square 44×44px icon button with accessible name and real hover/focus tooltip (+ optional Kbd).
 */
export default function IconButton({
  icon,
  label,
  shortcut,
  onClick,
  className = "",
  variant = "ghost",
  type = "button",
  disabled = false,
  ariaPressed,
  ...rest
}) {
  const tooltipId = useId();

  return (
    <span className="fv-icon-btn-wrap">
      <button
        type={type}
        className={`fv-icon-btn fv-icon-btn--${variant} ${className}`.trim()}
        aria-label={label}
        aria-describedby={tooltipId}
        aria-pressed={ariaPressed}
        disabled={disabled}
        onClick={onClick}
        {...rest}
      >
        {icon}
      </button>
      <span id={tooltipId} role="tooltip" className="fv-tooltip">
        <span>{label}</span>
        {shortcut && <kbd className="fv-kbd">{shortcut}</kbd>}
      </span>
    </span>
  );
}
