import React from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, m as Motion } from "framer-motion";
import {
  FiHome,
  FiPieChart,
  FiMic,
  FiMessageSquare,
  FiTarget,
  FiX,
} from "react-icons/fi";
import { useUser } from "../UserContext";
import { useVoiceSession } from "../context/VoiceSessionContext";
import MagneticButton from "./ui/MagneticButton";

const LEFT_ITEMS = [
  { to: "/", label: "Home", Icon: FiHome },
  { to: "/dashboard", label: "Dashboard", Icon: FiPieChart },
];

const RIGHT_ITEMS = [
  { to: "/chat", label: "Advisor", Icon: FiMessageSquare },
  { to: "/goals", label: "Goals", Icon: FiTarget },
];

function DockLink({ to, label, Icon, active }) {
  return (
    <Link to={to} className={`fv-dock__icon ${active ? "is-active" : ""}`} aria-label={label}>
      {active && (
        <Motion.span
          layoutId="fv-dock-pill"
          className="fv-dock__active-pill"
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        />
      )}
      <Icon size={20} aria-hidden="true" />
      <span className="fv-dock__tip" aria-hidden="true">{label}</span>
    </Link>
  );
}

/**
 * Icon-only bottom dock with Framer Motion shared-element layoutId pill morphing
 * and a magnetic Push-to-Talk center microphone orb.
 */
const Navbar = () => {
  const { user } = useUser();
  const location = useLocation();
  const {
    isListening,
    isProcessing,
    voiceLevel,
    recordDuration,
    interimTranscript,
    bannerMessage,
    errorMessage,
    startListening,
    stopListening,
    clearFeedback,
  } = useVoiceSession();

  if (!user || location.pathname === "/logup") return null;

  const showPill =
    isListening || isProcessing || Boolean(bannerMessage) || Boolean(errorMessage);

  const handlePointerDown = (e) => {
    e.preventDefault();
    startListening({ source: "navbar" });
  };

  const handlePointerUp = (e) => {
    e.preventDefault();
    stopListening();
  };

  const handleKeyDown = (e) => {
    if (e.key === " " && !e.repeat) {
      e.preventDefault();
      startListening({ source: "navbar" });
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === " ") {
      e.preventDefault();
      stopListening();
    }
  };

  return (
    <>
      <AnimatePresence>
        {showPill && (
          <Motion.div
            key="ptt-status-pill"
            className={`fv-ptt-pill ${isListening ? "is-listening" : ""}`}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, x: "-50%", scale: 0.96 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: 8, x: "-50%", scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            <span
              className={`fv-live-dot ${isListening || isProcessing ? "is-busy" : ""}`}
              aria-hidden="true"
            />
            <span className="fv-ptt-pill__text">
              {isListening
                ? interimTranscript || `Listening ${recordDuration.toFixed(1)}s · pause auto-saves`
                : isProcessing
                ? "Saving entry…"
                : errorMessage || bannerMessage}
            </span>
            {!isListening && !isProcessing && (
              <button
                type="button"
                className="fv-ptt-pill__close"
                aria-label="Dismiss notice"
                onClick={clearFeedback}
              >
                <FiX size={14} aria-hidden="true" />
              </button>
            )}
          </Motion.div>
        )}
      </AnimatePresence>

      <div className="fv-dock-shell">
        <Motion.nav
          className="fv-dock fv-dock--minimal"
          aria-label="Primary navigation"
          initial={{ y: 20, opacity: 0, scale: 0.94 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          whileHover={{ y: -2 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
        >
          {LEFT_ITEMS.map(({ to, label, Icon }) => (
            <DockLink
              key={to}
              to={to}
              label={label}
              Icon={Icon}
              active={location.pathname === to}
            />
          ))}

          <div className="fv-dock__center-slot">
            <MagneticButton
              type="button"
              strength={4}
              className={`fv-scanner-orb ${isListening ? "is-listening" : ""}`}
              style={
                isListening
                  ? {
                      scale: 1 + Math.min(0.14, voiceLevel / 480),
                    }
                  : undefined
              }
              aria-label={isListening ? "Release to save" : "Hold to speak"}
              aria-pressed={isListening}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={stopListening}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
            >
              <FiMic size={22} aria-hidden="true" />
            </MagneticButton>
          </div>

          {RIGHT_ITEMS.map(({ to, label, Icon }) => (
            <DockLink
              key={to}
              to={to}
              label={label}
              Icon={Icon}
              active={location.pathname === to}
            />
          ))}
        </Motion.nav>
      </div>
    </>
  );
};

export default Navbar;
