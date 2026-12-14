import React, { useEffect, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  MdDashboard,
  MdAdminPanelSettings,
  MdAddBusiness,
  MdCategory,
  MdMarkUnreadChatAlt,
  MdLogout,
} from "react-icons/md";
import { FaUser } from "react-icons/fa";

// Used to show message notifications
import MessageNotification from "./MessageNotification";

// Admin translations (Arabic / English)
import { useLang } from "./adminLang";

// Shared sidebar for all Admin pages
// open: show or hide the sidebar
// onDashboardClick: optional, runs when Dashboard is clicked (used by the Dashboard page)
export default function AdminSidebar({ open, onDashboardClick }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Current language and translation function
  const { t, isAr } = useLang();

  // Point the logout arrow the other way in Arabic
  const flip = { transform: isAr ? "scaleX(-1)" : "none" };

  // Control the logout confirmation window
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Close the confirmation window with the Esc key
  useEffect(() => {
    if (!showLogoutConfirm) return;
    const onKey = (e) => e.key === "Escape" && setShowLogoutConfirm(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showLogoutConfirm]);

  // Clear the login data and return to the home page
  const confirmLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setShowLogoutConfirm(false);
    navigate("/");
  };

  // Dashboard: if already on the Dashboard, scroll to the top
  const handleDashboardClick = () => {
    onDashboardClick?.();
    if (location.pathname === "/admin/dashboard") {
      document.querySelector(".content-wrapper")?.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  };

  return (
    <>
      <div className={`sidebar ${open ? "open" : ""}`}>
        {/* HCS logo */}
        <div className="sidebar-logo">
          <img src="/logo.png" alt="HCS" />
        </div>

        {/* Menu items (NavLink adds the "active" class automatically) */}
        <nav className="sidebar-content">
          <NavLink to="/admin/profile" className="sidebar-item">
            <FaUser className="sidebar-icon" />
            <span className="sidebar-label">{t("profile")}</span>
          </NavLink>

          <NavLink
            to="/admin/dashboard"
            className="sidebar-item"
            onClick={handleDashboardClick}
          >
            <MdDashboard className="sidebar-icon" />
            <span className="sidebar-label">{t("dashboard")}</span>
          </NavLink>

          <NavLink to="/admin/management" className="sidebar-item">
            <MdAdminPanelSettings className="sidebar-icon" />
            <span className="sidebar-label">{t("adminManagement")}</span>
          </NavLink>

          <NavLink to="/admin/register-center" className="sidebar-item">
            <MdAddBusiness className="sidebar-icon" />
            <span className="sidebar-label">{t("registerCenter")}</span>
          </NavLink>

          <NavLink to="/admin/treatments" className="sidebar-item">
            <MdCategory className="sidebar-icon" />
            <span className="sidebar-label">{t("categoryManagement")}</span>
          </NavLink>

          <NavLink to="/admin/messages" className="sidebar-item">
            <MdMarkUnreadChatAlt className="sidebar-icon" />
            <span className="sidebar-label">{t("messages")}</span>

            {/* Show message notifications */}
            <span className="sidebar-badge-slot">
              <MessageNotification />
            </span>
          </NavLink>
        </nav>

        {/* Logout (asks for confirmation first) */}
        <button
          type="button"
          className="sidebar-logout"
          onClick={() => setShowLogoutConfirm(true)}
        >
          <MdLogout className="sidebar-icon" style={flip} />
          <span>{t("logout")}</span>
        </button>
      </div>

      {/* Logout confirmation window */}
      {showLogoutConfirm && (
        <div
          className="ad-modal-overlay"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="ad-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ad-logout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ad-modal-icon">
              <MdLogout style={flip} />
            </div>
            <h3 id="ad-logout-title">{t("logoutTitle")}</h3>
            <p>{t("logoutText")}</p>
            <div className="ad-modal-actions">
              <button
                type="button"
                className="ad-btn-cancel"
                onClick={() => setShowLogoutConfirm(false)}
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                className="ad-btn-confirm"
                onClick={confirmLogout}
              >
                {t("logoutYes")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}