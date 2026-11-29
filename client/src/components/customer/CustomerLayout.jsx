import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { TiThMenu } from "react-icons/ti";
import { RiArrowGoBackFill } from "react-icons/ri";
import { CgProfile } from "react-icons/cg";
import {
  MdDarkMode,
  MdOutlineLanguage,
  MdDashboard,
  MdLocalHospital,
  MdEventAvailable,
  MdSmartToy,
  MdContactPhone,
  MdMarkUnreadChatAlt,
  MdLogout,
} from "react-icons/md";
import { FaSun, FaUser } from "react-icons/fa";
import "./Customer.css";


import logo from "../../assets/logo.png";

export default function CustomerLayout({ children }) {
  const [open, setOpen] = useState(true);
  const [unreadAdminMessages, setUnreadAdminMessages] = useState(0);
  const [unreadRefunds, setUnreadRefunds] = useState(0);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("customerDarkMode") === "true"
  );

  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem("customerDarkMode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const fetchUnreadMessages = async () => {
      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!user?._id) return;

      try {
        const res = await fetch("http://localhost:3002/messages");
        const data = await res.json();

        if (data.message === "success") {
          const unread = data.messages.filter(
            (msg) =>
              msg.customerId === user._id &&
              msg.sender === "admin" &&
              !msg.isRead
          );

          setUnreadAdminMessages(unread.length);
        }
      } catch (error) {
        console.error("Error fetching unread messages:", error);
      }
    };

    fetchUnreadMessages();

    const handleMessagesRead = () => {
      setUnreadAdminMessages(0);
    };

    window.addEventListener("adminMessagesRead", handleMessagesRead);
    const interval = setInterval(fetchUnreadMessages, 5000);

    return () => {
      clearInterval(interval);
      window.removeEventListener("adminMessagesRead", handleMessagesRead);
    };
  }, []);

  useEffect(() => {
    const fetchRefundNotifications = async () => {
      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!user?.email) return;

      try {
        const response = await fetch(
          `http://localhost:3002/notifications/customer/${encodeURIComponent(user.email)}`
        );

        const data = await response.json();

        if (data.message === "success") {
          const unread = (data.notifications || []).filter(
            (notification) =>
              notification.type === "refund" && !notification.isRead
          );

          setUnreadRefunds(unread.length);
        }
      } catch (error) {
        console.error("Error fetching refund notifications:", error);
      }
    };

    fetchRefundNotifications();

    const interval = setInterval(fetchRefundNotifications, 5000);

    const handleRefundsRead = () => {
      setUnreadRefunds(0);
    };

    window.addEventListener("refundNotificationsRead", handleRefundsRead);

    return () => {
      clearInterval(interval);
      window.removeEventListener("refundNotificationsRead", handleRefundsRead);
    };
  }, []);

  // إغلاق نافذة التأكيد بزر Esc
  useEffect(() => {
    if (!showLogoutConfirm) return;
    const onKey = (e) => e.key === "Escape" && setShowLogoutConfirm(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showLogoutConfirm]);

  const confirmLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setShowLogoutConfirm(false);
    navigate("/login");
  };

  const sideClass = ({ isActive }) => `cs-item ${isActive ? "cs-active" : ""}`;

  return (
    <div className={`customer-page ${darkMode ? "dark" : ""}`}>
      <div className="customer-navbar">
        <div className="nav-left">
          <button
            className="menu-btn"
            type="button"
            onClick={() => setOpen(!open)}
          >
            <TiThMenu className="menu-icon" />
          </button>

          <Link to="/customer/update-profile">
            <CgProfile className="profile-icon" />
          </Link>
        </div>

        <div className="nav-center">
          <NavLink
            to="/home"
            className={({ isActive }) => (isActive ? "active-link" : "")}
          >
            Home
          </NavLink>

          <NavLink
            to="/customer/centers"
            className={({ isActive }) => (isActive ? "active-link" : "")}
          >
            Centers
          </NavLink>

          <NavLink
            to="/login"
            className={({ isActive }) => (isActive ? "active-link" : "")}
          >
            Login
          </NavLink>
        </div>

        <div className="nav-right">
          {darkMode ? (
            <FaSun className="nav-icon" onClick={() => setDarkMode(false)} />
          ) : (
            <MdDarkMode className="nav-icon" onClick={() => setDarkMode(true)} />
          )}

          <MdOutlineLanguage className="nav-icon" />
        </div>
      </div>

      <div className="customer-main">
        <aside
          className={`customer-sidebar ${open ? "sidebar-open" : "sidebar-closed"}`}
        >
          <div className="cs-logo">
            <img src={logo} alt="HCS" />
          </div>

          <nav className="cs-nav">
            <NavLink to="/customer/update-profile" className={sideClass}>
              <FaUser className="cs-icon" />
              <span className="cs-label">Profile</span>
            </NavLink>

            <NavLink to="/customer/dashboard" className={sideClass}>
              <MdDashboard className="cs-icon" />
              <span className="cs-label">Dashboard</span>
            </NavLink>

            <NavLink to="/customer/centers" className={sideClass}>
              <MdLocalHospital className="cs-icon" />
              <span className="cs-label">Centers</span>
            </NavLink>

            <NavLink to="/customer/history" className={sideClass}>
              <MdEventAvailable className="cs-icon" />
              <span className="cs-label">Manage Booking</span>
              {unreadRefunds > 0 && (
                <span className="cs-badge">{unreadRefunds}</span>
              )}
            </NavLink>

            <NavLink to="/customer/chatbot" className={sideClass}>
              <MdSmartToy className="cs-icon" />
              <span className="cs-label">Chatbot</span>
            </NavLink>

            <NavLink to="/customer/contact" className={sideClass}>
              <MdContactPhone className="cs-icon" />
              <span className="cs-label">Centers Contact</span>
            </NavLink>

            <NavLink
              to="/customer/contact-admin"
              className={sideClass}
              onClick={() => setUnreadAdminMessages(0)}
            >
              <MdMarkUnreadChatAlt className="cs-icon" />
              <span className="cs-label">Messages With Admin</span>
              {unreadAdminMessages > 0 && (
                <span className="cs-badge">{unreadAdminMessages}</span>
              )}
            </NavLink>
          </nav>

          <button
            type="button"
            className="cs-logout"
            onClick={() => setShowLogoutConfirm(true)}
          >
            <MdLogout className="cs-icon" />
            <span>Logout</span>
          </button>
        </aside>

        {children}

        <div className="floating-back-btn" onClick={() => navigate(-1)}>
          <RiArrowGoBackFill />
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="cs-modal-overlay"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="cs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cs-logout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cs-modal-icon">
              <MdLogout />
            </div>
            <h3 id="cs-logout-title">Log out?</h3>
            <p>Are you sure you want to log out of your account?</p>
            <div className="cs-modal-actions">
              <button
                type="button"
                className="cs-btn-cancel"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cs-btn-confirm"
                onClick={confirmLogout}
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}