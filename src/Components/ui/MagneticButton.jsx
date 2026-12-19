import React from "react";
import { m as Motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Magnetic spring-physics micro-interaction wrapper (GPU transform only).
 */
export default function MagneticButton({
  children,
  className = "",
  strength = 5,
  onPointerMove,
  onPointerLeave,
  ...rest
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 320, damping: 22, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 320, damping: 22, mass: 0.4 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    x.set(Math.max(-strength, Math.min(strength, relX * strength)));
    y.set(Math.max(-strength, Math.min(strength, relY * strength)));
    onPointerMove?.(e);
  };

  const handleLeave = (e) => {
    x.set(0);
    y.set(0);
    onPointerLeave?.(e);
  };

  return (
    <Motion.button
      className={className}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.96 }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      {children}
    </Motion.button>
  );
}
