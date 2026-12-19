import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LazyMotion, domMax, MotionConfig } from "framer-motion";
import "./App.css";
import Home from "./Containers/Home";
import Dashboard from "./Containers/Dashboard";
import Chat from "./Containers/Chat";
import Goals from "./Containers/Goals";
import AgentWraper from "./Containers/AgentWraper";
import LogUp from "./Containers/LogUp";
import Onboarding from "./Containers/Onboarding";
import { Profile } from "./Components/Profile";
import TopBar from "./Components/TopBar";
import Navbar from "./Components/Navbar";
import IntroAnimation from "./Components/IntroAnimation";
import QuickCommandSheet from "./Components/QuickCommandSheet";
import OnboardingModal from "./Components/OnboardingModal";
import { DashboardSkeleton } from "./Components/ui/Skeleton";
import { auth } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { UserContext, useUser } from "./UserContext";
import { FinancialDataProvider, useFinancialData } from "./context/FinancialDataContext";
import { VoiceSessionProvider } from "./context/VoiceSessionContext";

function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          isAnonymous: firebaseUser.isAnonymous,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const value = { user, loading, signOut: () => signOut(auth) };
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

function PrivateRoute({ element, allowUnboarded = false, skipOnboarding }) {
  const { user, loading: authLoading } = useUser();
  const { userProfile, loading: finLoading } = useFinancialData();

  if (authLoading || (user && finLoading)) {
    return <DashboardSkeleton />;
  }
  if (!user) {
    return <Navigate to="/logup" replace />;
  }
  if (!allowUnboarded && !skipOnboarding && !userProfile?.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  return element;
}

function AppShell() {
  const {
    isIntakeOpen,
    setIsIntakeOpen,
    openIntakeSheet,
    isOnboardingOpen,
    setIsOnboardingOpen,
  } = useFinancialData();
  const { user } = useUser();
  const location = useLocation();
  const [skipOnboarding, setSkipOnboarding] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!user) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openIntakeSheet("text");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user, openIntakeSheet]);

  const isHome = location.pathname === "/";
  const isAuth = location.pathname === "/logup";
  const pageClass = isAuth
    ? "fv-page--auth"
    : isHome
    ? `fv-page fv-page--home ${user ? "has-dock" : ""}`
    : "fv-page";

  return (
    <div className={`fv-app ${isHome ? "fv-app--home" : ""}`}>
      <a href="#main-content" className="fv-skip-link">
        Skip to main content
      </a>
      <TopBar />
      <main id="main-content" className={pageClass}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/logup" element={<LogUp />} />
          <Route
            path="/onboarding"
            element={
              <PrivateRoute
                allowUnboarded
                skipOnboarding={skipOnboarding}
                element={<Onboarding onSkipSession={() => setSkipOnboarding(true)} />}
              />
            }
          />
          <Route
            path="/dashboard"
            element={<PrivateRoute skipOnboarding={skipOnboarding} element={<Dashboard />} />}
          />
          <Route
            path="/chat"
            element={<PrivateRoute skipOnboarding={skipOnboarding} element={<Chat />} />}
          />
          <Route
            path="/goals"
            element={<PrivateRoute skipOnboarding={skipOnboarding} element={<Goals />} />}
          />
          <Route
            path="/agent"
            element={<PrivateRoute skipOnboarding={skipOnboarding} element={<AgentWraper />} />}
          />
          <Route
            path="/profile"
            element={<PrivateRoute skipOnboarding={skipOnboarding} element={<Profile />} />}
          />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Navbar />
      <QuickCommandSheet
        open={isIntakeOpen}
        onClose={() => setIsIntakeOpen(false)}
      />
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
      />
    </div>
  );
}

function App() {
  const [introDone, setIntroDone] = useState(false);

  return (
    <LazyMotion features={domMax}>
      <MotionConfig reducedMotion={process.env.NODE_ENV === "production" ? "user" : "never"}>
        {!introDone && <IntroAnimation onComplete={() => setIntroDone(true)} />}
        <UserProvider>
          <FinancialDataProvider>
            <VoiceSessionProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </VoiceSessionProvider>
          </FinancialDataProvider>
        </UserProvider>
      </MotionConfig>
    </LazyMotion>
  );
}

export default App;
