
import React, { useEffect, useState } from "react";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Import icons used in Category Management
import { MdLanguage } from "react-icons/md";
import { FaMoon, FaSun, FaBars, FaHome, FaRegUserCircle } from "react-icons/fa";
import { IoLogOutOutline } from "react-icons/io5";

// Used to show message notifications
import MessageNotification from "./MessageNotification";

// Import page styling
import "./Admin.css";

export default function TreatmentManagement() {

  // Used to navigate between pages
  const navigate = useNavigate();

  // Control opening and closing the sidebar
  const [open, setOpen] = useState(true);

  // Control light mode and dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Store the list of treatments
  const [treatments, setTreatments] = useState([]);

  // Store error messages
  const [error, setError] = useState("");

  // Store the treatment name
  const [name, setName] = useState("");

  // Store the ID of the treatment being edited
  const [editingId, setEditingId] = useState(null);

  // Function to add a new treatment
  const addTreatment = async () => {

    // Check if the treatment name is empty
    if (!name.trim()) {
      alert("Please enter treatment name");
      return;
    }

    try {

      // Send POST request to add a new treatment
      const response = await fetch("http://localhost:3002/admin/treatments", {
        method: "POST",

        // Tell the backend we are sending JSON data
        headers: { "Content-Type": "application/json" },

        // Send the treatment name to the backend
        body: JSON.stringify({ name: name.trim() }),
      });

      // Convert the response to JSON
      const data = await response.json();

      // Check if the treatment was added successfully
      if (data.message === "success") {

        // Add the new treatment to the list and sort by name
        setTreatments((prev) =>
          [...prev, data.treatment].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );

        // Clear the treatment name input
        setName("");

      } else {

        // Show an error message if adding failed
        alert(data.message);
      }

    } catch (error) {

      // Show an error if the request fails
      alert("Failed to add treatment");
    }
  };

  // Get all treatments from the backend when the page loads
  useEffect(() => {

    // Send GET request to get all treatments
    fetch("http://localhost:3002/admin/treatments")

      // Convert the response to JSON
      .then((res) => res.json())

      .then((data) => {

        // Check if treatments were loaded successfully
        if (data.message === "success") {

          // Store treatments in the state
          setTreatments(data.treatments);

        } else {

          // Store error message
          setError(data.message);
        }
      })

      // Show an error if treatments cannot be loaded
      .catch(() => setError("Failed to load treatments"));

  }, []);

  // Function to save changes to a treatment
  const saveEdit = async () => {

    // Check if the treatment name is empty
    if (!name.trim()) {
      alert("Please enter treatment name");
      return;
    }

    try {

      // Send PUT request to update the selected treatment
      const response = await fetch(
        `http://localhost:3002/admin/treatments/${editingId}`,
        {
          method: "PUT",

          // Tell the backend we are sending JSON data
          headers: { "Content-Type": "application/json" },

          // Send the updated treatment name
          body: JSON.stringify({ name: name.trim() }),
        }
      );

      // Convert the response to JSON
      const data = await response.json();

      // Check if the treatment was updated successfully
      if (data.message === "success") {

        // Update the selected treatment and sort the list by name
        setTreatments((prev) =>
          prev
            .map((t) => (t._id === editingId ? data.treatment : t))
            .sort((a, b) => a.name.localeCompare(b.name))
        );

        // Clear the input field
        setName("");

        // Close editing mode
        setEditingId(null);

      } else {

        // Show an error if updating failed
        alert(data.message);
      }

    } catch (error) {

      // Show an error if the request fails
      alert("Failed to update treatment");
    }
  };

  // Display the Category Management page
  return (
    <div className={`admin-page ${darkMode ? "dark" : ""}`}>
      <div className="overlay">

        {/* Top navigation bar */}
        <div className="topbar">

          {/* Left side of the top bar */}
          <div className="topbar-left">

            {/* Open or close the sidebar */}
            <button
              className="icon-btn"
              onClick={() => setOpen(!open)}
            >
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

              {/* Current page */}
              <div className="sidebar-item active">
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

          {/* Main Category Management content */}
          <div className="content-wrapper">

            {/* Page title */}
            <h2 className="title">Category Management</h2>

            {/* Treatment Management card */}
            <div className="management-card">

              {/* Input for treatment name */}
              <input
                className="input"
                type="text"
                placeholder="Enter treatment name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              {/* Add treatment or save changes */}
              <button
                className="remove-btn"
                onClick={editingId ? saveEdit : addTreatment}
                style={{ background: "#76a37b" }}
              >
                {/* Change button text based on editing mode */}
                {editingId ? "Save Changes" : "Add Treatment"}
              </button>

              {/* Treatment List title */}
              <h3 style={{ margin: 0, color: darkMode ? "#fff" : "#3b3f2e" }}>
                Treatment Category List
              </h3>

              {/* Show error message if there is an error */}
              {error && (
                <p style={{ color: "#c0392b" }}>{error}</p>
              )}

              {/* Show message if no treatments are available */}
              {treatments.length === 0 && !error ? (
                <p>No treatments added yet.</p>
              ) : (

                // Display the treatment list
                <div className="records-grid" style={{ width: "100%" }}>

                  {/* Display each treatment */}
                  {treatments.map((treatment) => (
                    <div
                      className="dashboard-record-card"
                      key={treatment._id}
                      style={{ width: "100%", boxSizing: "border-box" }}
                    >

                      {/* Treatment name and Edit button */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "15px",
                        }}
                      >

                        {/* Display treatment name */}
                        <span>{treatment.name}</span>

                        {/* Edit the selected treatment */}
                        <button
                          onClick={() => {

                            // Store the selected treatment ID
                            setEditingId(treatment._id);

                            // Show the selected treatment name in the input
                            setName(treatment.name);
                          }}
                          style={{
                            background: "#76a37b",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            padding: "8px 16px",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
