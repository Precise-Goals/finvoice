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
