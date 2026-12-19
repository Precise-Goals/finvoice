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
