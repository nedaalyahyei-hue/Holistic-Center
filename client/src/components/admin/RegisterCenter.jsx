import React, { useState } from "react";
import "./Admin.css";

// Import icons used in the Register Center page
import { FaMoon, FaSun, FaBars, FaPlus, FaHome, FaEnvelope, FaEye, FaEyeSlash } from "react-icons/fa";
import { MdLanguage } from "react-icons/md";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Shared sidebar for all Admin pages
import AdminSidebar from "./AdminSidebar";

// Import center registration validation rules
import CenterValidation from "../../validations/CenterValidation";

// Import Admin profile icon
import { FaRegUserCircle } from "react-icons/fa";

// Admin translations (Arabic / English)
import { useLang } from "./adminLang";

export default function RegisterCenter() {

  // Used to navigate between pages
  const navigate = useNavigate();

  // Current language and translation functions
  const { t, ts, toggleLang, isAr } = useLang();

  // Control opening and closing the sidebar
  const [open, setOpen] = useState(true);

  // Control light mode and dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Store the center name
  const [name, setName] = useState("");

  // Store the center email
  const [email, setEmail] = useState("");

  // Store the center phone number
  const [phone, setPhone] = useState("");

  // Store the center Commercial Registration number
  const [crNumber, setCrNumber] = useState("");

  // Store the center password
  const [password, setPassword] = useState("");

  // Store the confirmation password
  const [confirmPassword, setConfirmPassword] = useState("");

  // Control showing or hiding the password
  const [showPassword, setShowPassword] = useState(false);

  // Control showing or hiding the confirmation password
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Store the success message (translation key)
  const [message, setMessage] = useState("");

  // Store the error message (translation key or server message)
  const [error, setError] = useState("");

  // Translate an error: our own keys first, then server messages
  const errorText = (value) =>
    value === "registrationFailed" || value === "cannotConnect" ? t(value) : ts(value);

  // Keep emails and numbers left-to-right, aligned with the page
  const ltrStyle = { textAlign: isAr ? "right" : "left" };

  // Style of the show / hide password icon
  const eyeStyle = {
    position: "absolute",
    insetInlineEnd: "15px",
    top: "50%",
    transform: "translateY(-50%)",
    cursor: "pointer",
    color: "#76a37b",
  };

  // Function to register a new center
  const handleRegister = async () => {

    // Clear previous success and error messages
    setMessage("");
    setError("");

    // Validate center registration fields
    try {

      // Check all fields using CenterValidation
      await CenterValidation.validate(
        {
          username: name,
          email,
          phone,
          crNumber,
          password,
          confirmPassword,
        },
        { abortEarly: true }
      );

    } catch (validationError) {

      // Show the validation error
      setError(validationError.message);
      return;
    }

    // Prepare new center information
    const newCenter = {
      username: name,
      email,
      phone,
      crNumber,
      password,
    };

    try {

      // Get the login token from local storage
      const token = localStorage.getItem("token");

      // Send POST request to register the new center
      const response = await fetch("http://localhost:3002/register-center", {
        method: "POST",

        // Tell the backend we are sending JSON data and a token
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        // Convert center information to JSON
        body: JSON.stringify(newCenter),
      });

      // Convert the server response to JSON
      const result = await response.json();

      // Check if registration failed
      if (!response.ok || result.message !== "success") {
        setError(result.message || "registrationFailed");
        return;
      }

    } catch (error) {

      // Show an error if the server cannot be reached
      setError("cannotConnect");
      return;
    }

    // Show success message after registration
    setMessage("confirmationSent");

    // Clear all registration fields
    setName("");
    setEmail("");
    setPhone("");
    setCrNumber("");
    setPassword("");
    setConfirmPassword("");
  };

  // Display the Register Center page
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
            <button className="icon-btn" onClick={() => navigate("/admin/messages")}><FaEnvelope /></button>

            {/* Go to Dashboard */}
            <button className="icon-btn" onClick={() => navigate("/admin/dashboard")}><FaHome /></button>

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

          {/* Main Register Center content */}
          <div className="content-wrapper">

            {/* Display HCS logo */}
            <img src="/logo.png" alt="logo" className="logo" />

            {/* Page title */}
            <h2 className="title">{t("registerNewCenter")}</h2>

            {/* Center registration form */}
            <div className="management-card">

              {/* Show success message */}
              {message && <p style={{ color: '#76a37b', fontWeight: 'bold' }}>{t(message)}</p>}

              {/* Show error message */}
              {error && <p style={{ color: '#c0392b', fontWeight: 'bold' }}>{errorText(error)}</p>}

              {/* Input for center name */}
              <input
                type="text"
                placeholder={t("enterNewCenterName")}
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              {/* Input for center email */}
              <input
                type="email"
                dir="ltr"
                style={ltrStyle}
                placeholder="centername@gmail.com"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              {/* Input for Commercial Registration number */}
              <input
                type="text"
                dir={crNumber ? "ltr" : undefined}
                style={ltrStyle}
                placeholder={t("crNumber")}
                className="input"
                value={crNumber}
                onChange={(e) => setCrNumber(e.target.value)}
              />

              {/* Input for phone number */}
              <input
                type="tel"
                dir={phone ? "ltr" : isAr ? "rtl" : "ltr"}
                style={ltrStyle}
                placeholder={t("phoneNumber")}
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />

              {/* Password input with show and hide option */}
              <div style={{ position: 'relative', width: '100%' }}>

                {/* Input for password */}
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("password")}
                  className="input"
                  style={{ paddingInlineEnd: "45px" }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                {/* Show or hide password when icon is clicked */}
                <span onClick={() => setShowPassword(!showPassword)} style={eyeStyle}>
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>

              {/* Confirm Password input with show and hide option */}
              <div style={{ position: 'relative', width: '100%' }}>

                {/* Input for confirmation password */}
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder={t("confirmCenterPassword")}
                  className="input"
                  style={{ paddingInlineEnd: "45px" }}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />

                {/* Show or hide confirmation password */}
                <span onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={eyeStyle}>
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>

              {/* Button to register the center */}
              <button
                className="remove-btn"
                style={{ backgroundColor: '#76a37b' }}
                onClick={handleRegister}
              >
                <FaPlus style={{ marginInlineEnd: '8px' }} /> {t("registerCenter")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}