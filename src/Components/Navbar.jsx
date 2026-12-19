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
