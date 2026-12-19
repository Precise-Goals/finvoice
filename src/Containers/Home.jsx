import React from "react";
import { useNavigate } from "react-router-dom";
import { m as Motion } from "framer-motion";
import { FiMic, FiArrowUpRight } from "react-icons/fi";
import { useUser } from "../UserContext";
import { useFinancialData } from "../context/FinancialDataContext";
import AnimatedNumber from "../Components/ui/AnimatedNumber";
import MagneticButton from "../Components/ui/MagneticButton";
import { HeroPortraitStage } from "../Components/ui/EditorialVectors";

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
          <div style={{ marginTop: "auto", marginBottom: "auto" }}>
            <h1 className="fv-aww-title">
              Speak once. Every rupee structured.
            </h1>
            {user ? (
              <div className="fv-aww-bal-block" style={{ marginTop: "20px" }}>
                <span className="fv-fm-label">Live balance</span>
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
    </section>
  );
}
