import React from "react";
import { useNavigate } from "react-router-dom";
import { m as Motion } from "framer-motion";
import { FiMic, FiArrowUpRight } from "react-icons/fi";
import { useUser } from "../UserContext";
import { useFinancialData } from "../context/FinancialDataContext";
import AnimatedNumber from "../Components/ui/AnimatedNumber";
import MagneticButton from "../Components/ui/MagneticButton";
import { HeroPortraitStage } from "../Components/ui/EditorialVectors";

const FLOW_STEPS = [
  { code: "01", label: "Hold & speak" },
  { code: "02", label: "Flash AI" },
  { code: "03", label: "90D forecast" },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { totalBalance } = useFinancialData();

  return (
    <section className="fv-aww-home" aria-label="FinVoice workspace overview">
      <div className="fv-aww-grid">
        <Motion.article
          className="fv-aww-vault"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="fv-mono-tag fv-aww-tag">
            Live voice ledger · 70+ languages
          </span>

          <div>
            <h1 className="fv-aww-title">
              Speak once. Every rupee structured.
            </h1>
            {user ? (
              <div className="fv-aww-bal-block" style={{ marginTop: "18px" }}>
                <span className="fv-mono-tag" style={{ color: "var(--ink-meta)" }}>
                  Live balance
                </span>
                <span className="fv-display-num fv-aww-bal">
                  <AnimatedNumber value={totalBalance} format="inr" />
                </span>
              </div>
            ) : (
              <p className="fv-aww-sub">
                Hold to speak. Instant breakdown, ledger, and forecast.
              </p>
            )}
          </div>

          <div>
            <MagneticButton
              type="button"
              className="fv-btn fv-btn--violet-pill"
              onClick={() => navigate(user ? "/dashboard" : "/logup")}
            >
              {user ? <FiArrowUpRight size={17} aria-hidden="true" /> : <FiMic size={16} aria-hidden="true" />}
              <span>{user ? "Open vault" : "Get started"}</span>
            </MagneticButton>
          </div>
        </Motion.article>

        <HeroPortraitStage />
      </div>

      <Motion.div
        className="fv-aww-strip"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        {FLOW_STEPS.map((item) => (
          <div key={item.code} className="fv-aww-strip__cell">
            <span className="fv-mono-tag" style={{ color: "var(--accent)" }}>
              {item.code}
            </span>
            <span className="fv-aww-strip__label">{item.label}</span>
          </div>
        ))}
      </Motion.div>
    </section>
  );
}
