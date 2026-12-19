import React, { useState, useEffect, useId } from "react";
import { useNavigate } from "react-router-dom";
import { updateProfile } from "firebase/auth";
import { FiEdit2, FiLogOut } from "react-icons/fi";
import { auth } from "../firebase";
import { useUser } from "../UserContext";
import { useFinancialData } from "../context/FinancialDataContext";
import IconButton from "./ui/IconButton";

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const AADHAAR_RE = /^\d{4}-\d{4}-\d{4}$/;

/**
 * Live-synced Profile & Settings reading/writing directly via FinancialDataContext
 * so avatar/name changes immediately reflect in TopBar, Dashboard, and Advisor.
 */
export const Profile = () => {
  const { user, signOut } = useUser();
  const { userProfile, updateProfileData } = useFinancialData();
  const navigate = useNavigate();
  const avatarTipId = useId();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatars, setShowAvatars] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  const [editData, setEditData] = useState({
    name: "",
    mobile: "",
    aadhaar: "",
    panCard: "",
    avatar: 1,
    email: "",
  });

  useEffect(() => {
    if (!isEditing) {
      setEditData({
        name: userProfile?.name || user?.displayName || "",
        mobile: userProfile?.mobile || "",
        aadhaar: userProfile?.aadhaar || "",
        panCard: userProfile?.panCard || "",
        avatar: userProfile?.avatar || 1,
        email: userProfile?.email || user?.email || "",
      });
    }
  }, [userProfile, user, isEditing]);

  const validate = (name, val) => {
    if (name === "name" && !String(val || "").trim()) return "Enter your name.";
    if (name === "aadhaar" && val && !AADHAAR_RE.test(val)) return "Format as XXXX-XXXX-XXXX.";
    if (name === "panCard" && val && !PAN_RE.test(val)) return "Format as ABCDE1234F.";
    return "";
  };

  const handleChange = (name, value) => {
    let nextVal = value;
    if (name === "aadhaar") {
      const d = value.replace(/\D/g, "").slice(0, 12);
      nextVal =
        d.length > 8
          ? `${d.slice(0, 4)}-${d.slice(4, 8)}-${d.slice(8, 12)}`
          : d.length > 4
          ? `${d.slice(0, 4)}-${d.slice(4, 8)}`
          : d;
    } else if (name === "panCard") {
      const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      nextVal = (
        clean.slice(0, 5).replace(/[^A-Z]/g, "") +
        clean.slice(5, 9).replace(/[^0-9]/g, "") +
        clean.slice(9, 10).replace(/[^A-Z]/g, "")
      ).slice(0, 10);
    }
    setEditData((prev) => ({ ...prev, [name]: nextVal }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {
      name: validate("name", editData.name),
      aadhaar: validate("aadhaar", editData.aadhaar),
      panCard: validate("panCard", editData.panCard),
    };
    setTouched({ name: true, aadhaar: true, panCard: true });
    setFieldErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setSaving(true);
    setError("");
    const ok = await updateProfileData(editData);
    if (ok && auth.currentUser) {
      await updateProfile(auth.currentUser, {
        displayName: editData.name,
        photoURL: `/${editData.avatar}.png`,
      }).catch(() => {});
    }
    setSaving(false);

    if (ok) {
      setIsEditing(false);
      setShowAvatars(false);
      setSuccess("Profile saved and synced.");
      setTimeout(() => setSuccess(""), 3000);
    } else {
      setError("Could not save profile changes. Check your connection and try again.");
    }
  };

  const activeAvatar = isEditing ? editData.avatar : userProfile?.avatar || 1;

  const handleAvatarSelect = async (n) => {
    setEditData((prev) => ({ ...prev, avatar: n }));
    setError("");
    const ok = await updateProfileData({ avatar: n });
    if (ok && auth.currentUser) {
      await updateProfile(auth.currentUser, { photoURL: `/${n}.png` }).catch(() => {});
    }
    if (ok) {
      setShowAvatars(false);
      setSuccess("Avatar updated.");
      setTimeout(() => setSuccess(""), 2500);
    } else {
      setError("Could not update avatar. Check your connection and try again.");
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    setError("");
    try {
      await signOut();
      navigate("/logup", { replace: true });
    } catch {
      setError("Could not log out right now. Try again.");
      setSigningOut(false);
    }
  };

  return (
    <div className="fv-settings fv-enter">
      <div className="fv-page-head">
        <div>
          <h1 className="fv-page-title">Profile</h1>
          <p className="fv-page-sub">Live-synced identity and account details.</p>
        </div>
      </div>

      {error && <div className="fv-alert fv-alert--error" role="alert">{error}</div>}
      {success && <div className="fv-alert fv-alert--success" role="status" aria-live="polite">{success}</div>}

      <section className="fv-panel fv-card-pad fv-profile-card">
        <div className="fv-profile-card__top">
          <div className="fv-avatar-row">
            <span className="fv-icon-btn-wrap">
              <button
                type="button"
                className="fv-avatar-pick-btn"
                aria-label="Change avatar"
                aria-describedby={avatarTipId}
                aria-expanded={showAvatars}
                onClick={() => setShowAvatars((v) => !v)}
              >
                <img
                  src={`/${activeAvatar}.png`}
                  alt=""
                  className="fv-avatar-lg"
                />
                <span className="fv-avatar-pencil-badge" aria-hidden="true">
                  <FiEdit2 size={12} />
                </span>
              </button>
              <span id={avatarTipId} role="tooltip" className="fv-tooltip fv-tooltip--left">
                <span>Change avatar</span>
              </span>
            </span>
            <div className="fv-profile-identity">
              <div className="fv-profile-identity__name">
                {userProfile?.name || user?.displayName || "FinVoice User"}
              </div>
              <div className="fv-profile-identity__email">
                {userProfile?.email || user?.email}
              </div>
            </div>
          </div>

          {!isEditing && (
            <IconButton
              icon={<FiEdit2 size={17} />}
              label="Edit details"
              variant="surface"
              onClick={() => setIsEditing(true)}
            />
          )}
        </div>

        {showAvatars && (
          <div className="fv-avatar-grid" style={{ marginBottom: "20px" }}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`fv-avatar-choice ${activeAvatar === n ? "is-selected" : ""}`}
                onClick={() => handleAvatarSelect(n)}
                aria-label={`Select avatar ${n}`}
              >
                <img src={`/${n}.png`} alt="" />
              </button>
            ))}
          </div>
        )}

        <form className="fv-form" onSubmit={handleSave} noValidate>
          <div className="fv-field">
            <label htmlFor="prof-name">Full name</label>
            <input
              id="prof-name"
              type="text"
              className={`fv-input ${touched.name && fieldErrors.name ? "is-invalid" : ""}`}
              disabled={!isEditing}
              placeholder="Aarav Mehta"
              value={editData.name}
              onBlur={() => {
                setTouched((p) => ({ ...p, name: true }));
                setFieldErrors((p) => ({ ...p, name: validate("name", editData.name) }));
              }}
              onFocus={() => setFieldErrors((p) => ({ ...p, name: "" }))}
              onChange={(e) => handleChange("name", e.target.value)}
            />
            {touched.name && fieldErrors.name && <p className="fv-field-error" role="alert">{fieldErrors.name}</p>}
          </div>

          <div className="fv-field">
            <label htmlFor="prof-email">Email</label>
            <input id="prof-email" type="email" className="fv-input" disabled value={editData.email} />
          </div>

          <div className="fv-field">
            <label htmlFor="prof-mobile">Mobile</label>
            <input
              id="prof-mobile"
              type="tel"
              className="fv-input"
              disabled={!isEditing}
              placeholder="9876543210"
              value={editData.mobile}
              onChange={(e) => handleChange("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
            />
          </div>

          <div className="fv-field">
            <label htmlFor="prof-pan">PAN (optional)</label>
            <input
              id="prof-pan"
              type="text"
              className={`fv-input ${touched.panCard && fieldErrors.panCard ? "is-invalid" : ""}`}
              disabled={!isEditing}
              placeholder="ABCDE1234F"
              value={editData.panCard}
              onBlur={() => {
                setTouched((p) => ({ ...p, panCard: true }));
                setFieldErrors((p) => ({ ...p, panCard: validate("panCard", editData.panCard) }));
              }}
              onFocus={() => setFieldErrors((p) => ({ ...p, panCard: "" }))}
              onChange={(e) => handleChange("panCard", e.target.value)}
            />
            {touched.panCard && fieldErrors.panCard && <p className="fv-field-error" role="alert">{fieldErrors.panCard}</p>}
          </div>

          <div className="fv-field">
            <label htmlFor="prof-aadhaar">Aadhaar (optional)</label>
            <input
              id="prof-aadhaar"
              type="text"
              className={`fv-input ${touched.aadhaar && fieldErrors.aadhaar ? "is-invalid" : ""}`}
              disabled={!isEditing}
              placeholder="XXXX-XXXX-XXXX"
              value={editData.aadhaar}
              onBlur={() => {
                setTouched((p) => ({ ...p, aadhaar: true }));
                setFieldErrors((p) => ({ ...p, aadhaar: validate("aadhaar", editData.aadhaar) }));
              }}
              onFocus={() => setFieldErrors((p) => ({ ...p, aadhaar: "" }))}
              onChange={(e) => handleChange("aadhaar", e.target.value)}
            />
            {touched.aadhaar && fieldErrors.aadhaar && <p className="fv-field-error" role="alert">{fieldErrors.aadhaar}</p>}
          </div>

          {isEditing && (
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="fv-btn fv-btn--secondary"
                onClick={() => {
                  setIsEditing(false);
                  setShowAvatars(false);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="fv-btn fv-btn--ink" aria-busy={saving ? "true" : undefined}>
                {saving ? "Saving…" : "Save profile"}
              </button>
            </div>
          )}
        </form>
      </section>

      <div className="fv-profile-logout">
        <button
          type="button"
          className="fv-btn fv-btn--logout"
          onClick={handleLogout}
          disabled={signingOut}
          aria-busy={signingOut ? "true" : undefined}
        >
          <FiLogOut size={17} aria-hidden="true" />
          <span>{signingOut ? "Logging out…" : "Log out"}</span>
        </button>
      </div>
    </div>
  );
};
