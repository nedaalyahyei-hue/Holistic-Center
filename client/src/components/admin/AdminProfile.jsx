
import React, { useState } from "react";
import "./Admin.css";

// Import icons used in the Admin Profile page
import { FaMoon, FaSun, FaBars, FaHome, FaEnvelope } from "react-icons/fa";
import { MdLanguage } from "react-icons/md";
import { IoLogOutOutline } from "react-icons/io5";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Used to show message notifications
import MessageNotification from "./MessageNotification";

// Import Admin profile icon
import { FaRegUserCircle } from "react-icons/fa";

export default function AdminProfile() {

    // Used to navigate between pages
    const navigate = useNavigate();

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
            alert("Please login as Admin");
            return;
        }

        // Check if all password fields are filled
        if (!currentPassword || !newPassword || !confirmPassword) {
            alert("All password fields are required");
            return;
        }

        // Check if the new passwords match
        if (newPassword !== confirmPassword) {
            alert("New passwords do not match");
            return;
        }

        // Check if the new password has at least 8 characters
        if (newPassword.length < 8) {
            alert("New password must be at least 8 characters");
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
                alert(data.message || "Failed to update password");
                return;
            }

            // Show success message
            alert("Password updated successfully!");

            // Clear all password fields
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

        } catch (error) {

            // Show an error if the request fails
            alert("Failed to update password");

        } finally {

            // Stop loading after the request finishes
            setLoading(false);
        }
    };

    // Display the Admin Profile page
    return (
        <div className={`admin-page ${darkMode ? "dark" : ""}`}>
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
                            title="Admin Profile"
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
                            Dashboard
                        </span>

                        {/* Go to Admin Management */}
                        <span
                            className="nav-item"
                            onClick={() => navigate("/admin/management")}
                        >
                            Admin Management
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

                        {/* Language icon */}
                        <button className="icon-btn">
                            <MdLanguage />
                        </button>
                    </div>
                </div>

                {/* Main page layout */}
                <div className="layout">

                    {/* Sidebar navigation menu */}
                    <div className={`sidebar ${open ? "open" : ""}`}>
                        <div className="sidebar-content">

                            {/* Dashboard menu */}
                            <div
                                className="sidebar-item"
                                onClick={() => navigate("/admin/dashboard")}
                            >
                                Dashboard
                            </div>

                            {/* Admin Management menu */}
                            <div
                                className="sidebar-item"
                                onClick={() => navigate("/admin/management")}
                            >
                                Admin Management
                            </div>

                            {/* Register Center menu */}
                            <div
                                className="sidebar-item"
                                onClick={() => navigate("/admin/register-center")}
                            >
                                Register Center
                            </div>

                            {/* Category Management menu */}
                            <div
                                className="sidebar-item"
                                onClick={() => navigate("/admin/treatments")}
                            >
                                Category Management
                            </div>

                            {/* Messages menu */}
                            <div
                                className="sidebar-item"
                                onClick={() => navigate("/admin/messages")}
                            >
                                Messages

                                {/* Show message notifications */}
                                <MessageNotification />
                            </div>
                        </div>

                        {/* Logout and return to home page */}
                        <div
                            className="sidebar-logout"
                            onClick={() => navigate("/")}
                        >
                            <IoLogOutOutline style={{ marginRight: "8px" }} />
                            Logout
                        </div>
                    </div>

                    {/* Main Admin Profile content */}
                    <div className="content-wrapper">

                        {/* Display HCS logo */}
                        <img src="/logo.png" alt="HCS" className="logo" />

                        {/* Page title */}
                        <h2 className="title">Admin Profile</h2>

                        {/* Admin Profile form */}
                        <div className="management-card">

                            {/* Run handleUpdate when the form is submitted */}
                            <form onSubmit={handleUpdate}>

                                {/* Display Admin username */}
                                <input
                                    type="text"
                                    className="input"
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
                                    placeholder="Current Password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    required
                                />

                                {/* Input for new password */}
                                <input
                                    type="password"
                                    className="input"
                                    placeholder="New Password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />

                                {/* Input to confirm the new password */}
                                <input
                                    type="password"
                                    className="input"
                                    placeholder="Confirm New Password"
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
                                    {loading ? "Updating..." : "Update Password"}
                                </button>

                            </form>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
