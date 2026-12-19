import React, { useState, useEffect } from "react";
import { updateProfile } from "firebase/auth";
import { FiEdit2, FiSliders } from "react-icons/fi";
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
  const { user } = useUser();
  const { userProfile, updateProfileData, setIsOnboardingOpen } = useFinancialData();

  const [isEditing, setIsEditing] = useState(false);
  const [showAvatars, setShowAvatars] = useState(false);
  const [saving, setSaving] = useState(false);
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

  return (
    <div className="fv-settings fv-enter">
      <div className="fv-page-head">
        <div>
          <h1 className="fv-page-title">Profile</h1>
          <p className="fv-page-sub">Live-synced identity and setup preferences.</p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <IconButton
            icon={<FiSliders size={18} />}
            label="Open setup wizard"
            variant="surface"
            onClick={() => setIsOnboardingOpen(true)}
          />
          {!isEditing && (
            <IconButton
              icon={<FiEdit2 size={18} />}
              label="Edit profile"
              variant="surface"
              onClick={() => setIsEditing(true)}
            />
          )}
        </div>
      </div>

      {error && <div className="fv-alert fv-alert--error" role="alert">{error}</div>}
      {success && <div className="fv-alert fv-alert--success" role="status" aria-live="polite">{success}</div>}

