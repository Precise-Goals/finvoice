import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, browserLocalPersistence, setPersistence } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

// Preserved existing Firebase project configuration (finvoice-f12cb)
const firebaseConfig = {
  apiKey: "AIzaSyBzwIU09yq6SLpRZTbx6smuVveKLOK1t9A",
  authDomain: "finvoice-f12cb.firebaseapp.com",
  projectId: "finvoice-f12cb",
  storageBucket: "finvoice-f12cb.firebasestorage.app",
  messagingSenderId: "239074027183",
  appId: "1:239074027183:web:045974c5da32ced92b965a",
  measurementId: "G-VT95G9CWJB",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
if (typeof window !== "undefined") {
  setPersistence(auth, browserLocalPersistence).catch(() => {});
}
const rtdb = getDatabase(app);
const firestoreDb = getFirestore(app);

let analytics = null;
if (typeof window !== "undefined") {
  isSupported()
    .then((ok) => {
      if (ok) analytics = getAnalytics(app);
    })
    .catch(() => {});
}

// Optional non-breaking App Check: only activates when a reCAPTCHA Enterprise site key is provided
let appCheck = null;
export const initOptionalAppCheck = () => {
  if (appCheck || typeof window === "undefined") return appCheck;
  const siteKey = import.meta.env?.VITE_RECAPTCHA_SITE_KEY;
  if (!siteKey) return null;

  if (import.meta.env?.DEV) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN =
      import.meta.env?.VITE_APPCHECK_DEBUG_TOKEN || true;
  }

  try {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check initialization skipped:", err);
  }
  return appCheck;
};

initOptionalAppCheck();

export { app, analytics, auth, rtdb, firestoreDb, appCheck };
