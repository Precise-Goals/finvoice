import { useEffect, useState } from "react";

const SEEN_KEY = "finvoice:intro_seen";

export default function IntroAnimation({ onComplete }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen =
      typeof sessionStorage !== "undefined" &&
      sessionStorage.getItem(SEEN_KEY) === "1";

    if (reduced || alreadySeen) {
      onComplete?.();
      return;
    }

    sessionStorage.setItem(SEEN_KEY, "1");
    const leaveTimer = setTimeout(() => setLeaving(true), 200);
    const doneTimer = setTimeout(() => onComplete?.(), 380);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div className={`fv-splash ${leaving ? "is-leaving" : ""}`} aria-hidden="true">
      <img src="/LOGO.png" alt="" className="fv-splash__logo" />
      <span className="fv-splash__wordmark">FinVoice</span>
    </div>
  );
}
