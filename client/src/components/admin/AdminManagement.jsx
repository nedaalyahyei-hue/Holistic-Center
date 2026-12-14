import React, { useState, useEffect } from "react";
import "./Admin.css";

// Import icons used in Admin Management
import { FaMoon, FaSun, FaBars, FaTrashAlt, FaRegUserCircle } from "react-icons/fa";
import { MdLanguage } from "react-icons/md";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Shared sidebar for all Admin pages
import AdminSidebar from "./AdminSidebar";

// Admin translations (Arabic / English)
import { useLang } from "./adminLang";

export default function AdminManagement() {

  // Used to navigate between pages
  const navigate = useNavigate();

  // Current language and translation functions
  const { t, ts, toggleLang, isAr } = useLang();

  // Control opening and closing the sidebar
  const [open, setOpen] = useState(true);

  // Store the Admin menu status
  const [showAdminMenu, setShowAdminMenu] = useState(false);

  // Control light mode and dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Store the center name
  const [centerName, setCenterName] = useState("");

  // Store all registered centers
  const [centers, setCenters] = useState([]);

  // Store the ID of the center being edited
  const [editingCenterId, setEditingCenterId] = useState(null);

  // Store the new center name
  const [newCenterName, setNewCenterName] = useState("");

  // Get all registered centers from the backend
  useEffect(() => {
    const fetchCenters = async () => {
      try {

        // Send GET request to the centers API
        const response = await fetch("http://localhost:3002/admin/centers");

        // Check if the request failed
        if (!response.ok) {
          throw new Error("Failed to fetch centers");
        }

        // Convert the response to JSON
        const data = await response.json();

        // Store centers in the state
        setCenters(data);

      } catch (error) {

        // Show an error if centers cannot be loaded
        console.error("Error fetching centers:", error);
      }
    };

    // Run the function when the page loads
    fetchCenters();
  }, []);

  // Save the updated center name
  const handleSaveCenter = async () => {

    // Check if the center name is empty
    if (!newCenterName.trim()) {
      alert(t("enterCenterName"));
      return;
    }

    try {

      // Send PUT request to update the center name
      const response = await fetch(
        `http://localhost:3002/admin/centers/${editingCenterId}`,
        {
          method: "PUT",

          // Tell the backend we are sending JSON data
          headers: {
            "Content-Type": "application/json",
          },

          // Send the new center name to the backend
          body: JSON.stringify({
            centerName: newCenterName.trim(),
          }),
        }
      );

      // Convert the response to JSON
      const result = await response.json();

      // Check if the update failed
      if (!response.ok) {
        alert(result.message ? ts(result.message) : t("updateFailed"));
        return;
      }

      // Update the center name in the displayed list
      setCenters((prev) =>
        prev.map((center) =>
          center._id === editingCenterId
            ? result.center
            : center
        )
      );

      // Close editing mode
      setEditingCenterId(null);

      // Clear the input field
      setNewCenterName("");

      // Show success message
      alert(t("nameUpdated"));

    } catch (error) {

      // Show an error if the server cannot be reached
      alert(t("cannotConnect"));
    }
  };

  // Block or unblock a center
  const handleBlockCenter = async (center) => {

    // Ask the Admin to confirm the action
    const confirmed = window.confirm(
      t(center.isBlocked ? "confirmUnblock" : "confirmBlock", {
        name: center.centerName,
      })
    );

    // Stop if the Admin cancels
    if (!confirmed) return;

    try {

      // Send PUT request to change the center status
      const response = await fetch(
        `http://localhost:3002/admin/centers/${center._id}/block`,
        {
          method: "PUT",
        }
      );

      // Convert the response to JSON
      const result = await response.json();

      // Check if the request failed
      if (!response.ok || result.message !== "success") {
        alert(result.message ? ts(result.message) : t("statusFailed"));
        return;
      }

      // Update the block status in the displayed list
      setCenters((prev) =>
        prev.map((item) =>
          item._id === center._id
            ? { ...item, isBlocked: result.isBlocked }
            : item
        )
      );

      // Show a success message
      alert(t(result.isBlocked ? "centerBlocked" : "centerUnblocked"));

    } catch (error) {

      // Show an error if the server cannot be reached
      alert(t("cannotConnect"));
    }
  };

  // Display the Admin Management page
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
            <span className="nav-item" onClick={() => navigate("/admin/dashboard")}>
              {t("dashboard")}
            </span>

            {/* Current page */}
            <span className="nav-item active">
              {t("adminManagement")}
            </span>
          </div>

          {/* Right side of the top bar */}
          <div className="topbar-right">

            {/* Change between dark mode and light mode */}
            <button className="icon-btn" onClick={() => setDarkMode(!darkMode)}>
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

          {/* Main Admin Management content */}
          <div className="content-wrapper">

            {/* Display HCS logo */}
            <img src="/logo.png" alt="logo" className="logo" />

            {/* Page title */}
            <h2 className="title">{t("adminManagement")}</h2>

            {/* Centers Management card */}
            <div
              className="management-card"
              style={{
                width: "90%",
                maxWidth: "900px",
                padding: "30px",
                background: "#ffffff",
                borderRadius: "18px",
              }}
            >

              {/* Centers Management title */}
              <h2 style={{ color: "#34483D", marginBottom: "25px" }}>
                {t("centersManagement")}
              </h2>

              {/* Table to display registered centers */}
              <table style={{ width: "100%", borderCollapse: "collapse" }}>

                {/* Table headings */}
                <thead>
                  <tr>
                    <th style={{ padding: "15px", textAlign: "start" }}>
                      {t("centerName")}
                    </th>
                    <th style={{ padding: "15px", textAlign: "center" }}>
                      {t("actions")}
                    </th>
                  </tr>
                </thead>

                {/* Table body */}
                <tbody>

                  {/* Display each registered center */}
                  {centers.map((center) => (
                    <tr key={center._id}>

                      {/* Display center name or editing input */}
                      <td style={{ padding: "15px", borderTop: "1px solid #eee" }}>

                        {/* Show input when editing, otherwise show center name */}
                        {editingCenterId === center._id ? (
                          <input
                            type="text"
                            dir="auto"
                            value={newCenterName}
                            onChange={(e) => setNewCenterName(e.target.value)}
                            style={{
                              padding: "10px",
                              border: "1px solid #79A99D",
                              borderRadius: "8px",
                              width: "80%",
                            }}
                          />
                        ) : (
                          <bdi>{center.centerName}</bdi>
                        )}
                      </td>

                      {/* Action buttons */}
                      <td
                        style={{
                          padding: "15px",
                          borderTop: "1px solid #eee",
                          textAlign: "center",
                        }}
                      >

                        {/* Update or Save center name */}
                        <button
                          type="button"
                          onClick={() => {

                            // Save changes if the center is being edited
                            if (editingCenterId === center._id) {
                              handleSaveCenter();
                            } else {

                              // Start editing the selected center
                              setEditingCenterId(center._id);
                              setNewCenterName(center.centerName || "");
                            }
                          }}
                          style={{
                            background: "#79A99D",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            padding: "10px 18px",
                            marginInlineEnd: "10px",
                          }}
                        >
                          {/* Change button text between Update and Save */}
                          {editingCenterId === center._id ? t("save") : t("update")}
                        </button>

                        {/* Block or Unblock center */}
                        <button
                          type="button"
                          onClick={() => handleBlockCenter(center)}
                          style={{
                            background: center.isBlocked ? "#79A99D" : "#C75B52",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            padding: "10px 18px",
                          }}
                        >
                          {/* Change button text based on center status */}
                          {center.isBlocked ? t("unblock") : t("block")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}