/**
 * Pure atomic voice session transition guard (shared by React provider & unit tests).
 * Guarantees at most one active microphone owner across the entire app.
 */
export const VOICE_STATES = [
  "idle",
  "requesting_mic",
  "connecting",
  "listening",
  "processing",
  "responding",
  "error",
];

export const createVoiceMutex = () => {
  let activeId = 0;
  let state = "idle";
  let source = null;

  return {
    getState: () => ({ activeId, state, source }),
    tryAcquire: (nextSource = "navbar") => {
      if (state !== "idle" && state !== "error") {
        return { acquired: false, token: null, state, source };
      }
      activeId += 1;
      state = "requesting_mic";
      source = nextSource;
      return { acquired: true, token: activeId, state, source };
    },
    transition: (token, nextState) => {
      if (token !== activeId) return false;
      if (!VOICE_STATES.includes(nextState)) return false;
      state = nextState;
      if (nextState === "idle") source = null;
      return true;
    },
    release: (token) => {
      if (token !== activeId) return false;
      state = "idle";
      source = null;
      return true;
    },
    forceReset: () => {
      activeId += 1;
      state = "idle";
      source = null;
      return activeId;
    },
  };
};
