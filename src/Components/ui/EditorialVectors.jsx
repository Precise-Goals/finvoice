import React, { useRef } from "react";
import { m as Motion, useScroll, useTransform } from "framer-motion";

/**
 * Luminous Grok + Apple Light Theme portrait stage wrapping /man.webp.
 * Space-black orbital ring + Apple System Blue live trajectory curve.
 */
export function HeroPortraitStage() {
  return (
    <div className="fv-portrait-stage" aria-label="FinVoice voice assistant preview">
      <svg
        className="fv-portrait-stage__arc"
        viewBox="0 0 124 124"
        fill="none"
        aria-hidden="true"
      >
        <Motion.circle
          cx="62"
          cy="62"
          r="52"
          stroke="#1D1D1F"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeDasharray="5 6"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <Motion.circle
          cx="62"
          cy="62"
          r="38"
          stroke="#0071E3"
          strokeOpacity="0.55"
          strokeWidth="1.75"
          initial={{ scale: 0.86, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>

      <div className="fv-portrait-stage__inner">
        <Motion.img
          src="/man.webp"
          alt="Minimal illustration of a person managing finances by voice"
          className="fv-portrait-stage__img"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <svg
        className="fv-portrait-stage__ribbon"
        viewBox="0 0 380 44"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <Motion.path
          d="M2 30 C 74 4, 154 44, 244 16 C 304 -2, 344 18, 378 12"
          stroke="#0071E3"
          strokeWidth="2.25"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.0, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>

      <Motion.div
        className="fv-portrait-stage__badge fv-mono-tag"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <span className="fv-portrait-stage__dot" aria-hidden="true" />
        <span>Auto-pause · Instant save</span>
      </Motion.div>
    </div>
  );
}

/**
 * Scroll-linked monochrome + Apple Blue vector ribbon bridging cards and ledgers.
 */
export function LedgerFlowAccent() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-8, 8]);

  return (
    <Motion.div ref={ref} className="fv-flow-accent" style={{ y }} aria-hidden="true">
      <svg viewBox="0 0 1200 26" fill="none" preserveAspectRatio="none">
        <Motion.path
          d="M0 14 C 190 2, 380 24, 600 13 C 820 2, 1010 24, 1200 12"
          stroke="#0071E3"
          strokeOpacity="0.34"
          strokeWidth="1.5"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <Motion.path
          d="M0 18 C 240 24, 460 4, 720 16 C 920 24, 1060 6, 1200 16"
          stroke="#1D1D1F"
          strokeOpacity="0.14"
          strokeWidth="1"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.0, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </Motion.div>
  );
}
