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

// Shared sidebar for all Admin pages
// open: show or hide the sidebar
// onDashboardClick: optional, runs when Dashboard is clicked (used by the Dashboard page)
export default function AdminSidebar({ open, onDashboardClick }) {
  const navigate = useNavigate();
  const location = useLocation();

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
            <span className="sidebar-label">Profile</span>
          </NavLink>

          <NavLink
            to="/admin/dashboard"
            className="sidebar-item"
            onClick={handleDashboardClick}
          >
            <MdDashboard className="sidebar-icon" />
            <span className="sidebar-label">Dashboard</span>
          </NavLink>

          <NavLink to="/admin/management" className="sidebar-item">
            <MdAdminPanelSettings className="sidebar-icon" />
            <span className="sidebar-label">Admin Management</span>
          </NavLink>

          <NavLink to="/admin/register-center" className="sidebar-item">
            <MdAddBusiness className="sidebar-icon" />
            <span className="sidebar-label">Register Center</span>
          </NavLink>

          <NavLink to="/admin/treatments" className="sidebar-item">
            <MdCategory className="sidebar-icon" />
            <span className="sidebar-label">Category Management</span>
          </NavLink>

          <NavLink to="/admin/messages" className="sidebar-item">
            <MdMarkUnreadChatAlt className="sidebar-icon" />
            <span className="sidebar-label">Messages</span>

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
          <MdLogout className="sidebar-icon" />
          <span>Logout</span>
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
              <MdLogout />
            </div>
            <h3 id="ad-logout-title">Log out?</h3>
            <p>Are you sure you want to log out of your account?</p>
            <div className="ad-modal-actions">
              <button
                type="button"
                className="ad-btn-cancel"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="ad-btn-confirm"
                onClick={confirmLogout}
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}