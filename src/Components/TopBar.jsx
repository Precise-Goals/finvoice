import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useUser } from "../UserContext";
import { useFinancialData } from "../context/FinancialDataContext";

export default function TopBar() {
  const { user } = useUser();
  const { userProfile } = useFinancialData();
  const location = useLocation();
  const navigate = useNavigate();

  if (location.pathname === "/logup") return null;

  return (
    <header className="fv-topbar">
      <div className="fv-topbar__inner">
        <Link to="/" className="fv-brand">
          <span className="fv-brand__dot" aria-hidden="true" />
          <span>FinVoice</span>
        </Link>

        <div className="fv-topbar__actions">
          {user ? (
            <button
              type="button"
              className="fv-profile-btn"
              aria-label="Profile"
              onClick={() => navigate("/profile")}
            >
              <img
                src={`/${userProfile?.avatar || 1}.png`}
                alt=""
                className="fv-topbar__avatar"
              />
            </button>
          ) : (
            <Link to="/logup" className="fv-btn fv-btn--ink">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
