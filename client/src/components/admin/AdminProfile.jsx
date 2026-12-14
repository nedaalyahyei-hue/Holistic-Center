import React, { useState } from "react";
import "./Admin.css";

// Import icons used in the Admin Profile page
import { FaMoon, FaSun, FaBars, FaHome, FaEnvelope } from "react-icons/fa";
import { MdLanguage } from "react-icons/md";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Shared sidebar for all Admin pages
import AdminSidebar from "./AdminSidebar";

// Import Admin profile icon
import { FaRegUserCircle } from "react-icons/fa";

// Admin translations (Arabic / English)
import { useLang } from "./adminLang";

export default function AdminProfile() {

    // Used to navigate between pages
    const navigate = useNavigate();

    // Current language and translation functions
    const { t, ts, toggleLang, isAr } = useLang();

    // Control opening and closing the sidebar
    const [open, setOpen] = useState(true);

    // Control light mode and dark mode
    const [darkMode, setDarkMode] = useState(false);

    // Store the current password
    const [currentPassword, setCurrentPassword] = useState("");

    // Store the new password
    const [newPassword, setNewPassword] = useState("");

    // Store the confirmation password
    const [confirmPassword, setConfirmPassword] = useState("");

    // Control loading while updating the password
    const [loading, setLoading] = useState(false);

    // Get the logged-in user from local storage
    const savedUser = JSON.parse(localStorage.getItem("user") || "null");

    // Get the Admin ID
    const adminId = savedUser?._id;

    // Function to update the Admin password
    const handleUpdate = async (e) => {

        // Prevent the page from refreshing
        e.preventDefault();

        // Check if the logged-in user is Admin
        if (!adminId || savedUser?.role !== "admin") {
            alert(t("loginAsAdmin"));
            return;
        }

        // Check if all password fields are filled
        if (!currentPassword || !newPassword || !confirmPassword) {
            alert(t("passwordsRequired"));
            return;
        }

        // Check if the new passwords match
        if (newPassword !== confirmPassword) {
            alert(t("passwordsMismatch"));
            return;
        }

        // Check if the new password has at least 8 characters
        if (newPassword.length < 8) {
            alert(t("passwordTooShort"));
            return;
        }

        try {

            // Start loading
            setLoading(true);

            // Send PUT request to update the Admin password
            const response = await fetch(
                `http://localhost:3002/admin/profile/${adminId}`,
                {
                    method: "PUT",

                    // Tell the backend we are sending JSON data
                    headers: {
                        "Content-Type": "application/json",
                    },

                    // Send password information to the backend
                    body: JSON.stringify({
                        currentPassword,
                        newPassword,
                        confirmPassword,
                    }),
                }
            );

            // Convert the response to JSON
            const data = await response.json();

            // Check if updating the password failed
            if (!response.ok || data.message !== "success") {
                alert(data.message ? ts(data.message) : t("passwordUpdateFailed"));
                return;
            }

            // Show success message
            alert(t("passwordUpdated"));

            // Clear all password fields
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

        } catch (error) {

            // Show an error if the request fails
            alert(t("passwordUpdateFailed"));

        } finally {

            // Stop loading after the request finishes
            setLoading(false);
        }
    };

    // Display the Admin Profile page
    return (
        <div className={`admin-page ${darkMode ? "dark" : ""}`} dir={isAr ? "rtl" : "ltr"}>
            <div className="overlay">

                {/* Top navigation bar */}
                <div className="topbar">

                    {/* Left side of the top bar */}
                    <div className="topbar-left">

                        {/* Open or close the sidebar */}
                        <button className="icon-btn" onClick={() => setOpen(!open)}>
                            <FaBars />
                        </button>

                        {/* Go to Admin Profile */}
                        <button
                            className="icon-btn"
                            onClick={() => navigate("/admin/profile")}
                            title={t("adminProfile")}
                            style={{ fontSize: "38px" }}
                        >
                            <FaRegUserCircle />
                        </button>
                    </div>

                    {/* Center navigation links */}
                    <div className="topbar-center">

                        {/* Go to Dashboard */}
                        <span
                            className="nav-item"
                            onClick={() => navigate("/admin/dashboard")}
                        >
                            {t("dashboard")}
                        </span>

                        {/* Go to Admin Management */}
                        <span
                            className="nav-item"
                            onClick={() => navigate("/admin/management")}
                        >
                            {t("adminManagement")}
                        </span>
                    </div>

                    {/* Right side of the top bar */}
                    <div className="topbar-right">

                        {/* Go to Admin Messages */}
                        <button
                            className="icon-btn"
                            onClick={() => navigate("/admin/messages")}
                        >
                            <FaEnvelope />
                        </button>

                        {/* Go to Dashboard */}
                        <button
                            className="icon-btn"
                            onClick={() => navigate("/admin/dashboard")}
                        >
                            <FaHome />
                        </button>

                        {/* Change between dark mode and light mode */}
                        <button
                            className="icon-btn"
                            onClick={() => setDarkMode(!darkMode)}
                        >
                            {darkMode ? <FaSun color="#f1c40f" /> : <FaMoon />}
                        </button>

                        {/* Switch between Arabic and English */}
                        <button className="icon-btn" onClick={toggleLang} title={t("language")}>
                            <MdLanguage />
                        </button>
                    </div>
                </div>

                {/* Main page layout */}
                <div className="layout">

                    {/* Sidebar navigation menu (shared component) */}
                    <AdminSidebar open={open} />

                    {/* Main Admin Profile content */}
                    <div className="content-wrapper">

                        {/* Display HCS logo */}
                        <img src="/logo.png" alt="HCS" className="logo" />

                        {/* Page title */}
                        <h2 className="title">{t("adminProfile")}</h2>

                        {/* Admin Profile form */}
                        <div className="management-card">

                            {/* Run handleUpdate when the form is submitted */}
                            <form onSubmit={handleUpdate}>

                                {/* Display Admin username */}
                                <input
                                    type="text"
                                    className="input"
                                    dir="auto"
                                    value={savedUser?.username || ""}
                                    readOnly
                                    style={{
                                        backgroundColor: "#e9ecef",
                                        cursor: "not-allowed",
                                    }}
                                />

                                {/* Input for current password */}
                                <input
                                    type="password"
                                    className="input"
                                    placeholder={t("currentPassword")}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    required
                                />
                                {/* Input for new password */}
                                <input
                                    type="password"
                                    className="input"
                                    placeholder={t("newPassword")}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />

                                {/* Input to confirm the new password */}
                                <input
                                    type="password"
                                    className="input"
                                    placeholder={t("confirmPassword")}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />

                                {/* Button to update the password */}
                                <button
                                    type="submit"
                                    className="remove-btn"
                                    style={{ backgroundColor: "#76a37b" }}
                                    disabled={loading}
                                >

                                    {/* Show Updating while loading */}
                                    {loading ? t("updating") : t("updatePassword")}
                                </button>

                            </form>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}