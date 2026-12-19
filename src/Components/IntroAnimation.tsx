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
