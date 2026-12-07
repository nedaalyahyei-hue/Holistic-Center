import React, { useState, useEffect, useMemo } from "react";
import { FaEdit, FaTimesCircle, FaClock, FaSearch, FaTimes } from "react-icons/fa";
import {
  MdAttachMoney, MdOutlineMedicalServices, MdEmail, MdAccountCircle, MdEventAvailable,
} from "react-icons/md";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import "./UpdateandCancelAppointment.css";
import CenterShell from "./CenterShell";
import { useLang } from "./centerLang";

const API = "http://localhost:3002";

export default function UpdateandCancelAppointment() {
  const navigate = useNavigate();
  const { t, ts, lang } = useLang();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  // booking id -> true once the center confirms the customer's permission by phone (design only)
  const [phoneOk, setPhoneOk] = useState({});

  const user = JSON.parse(localStorage.getItem("user"));

  const loadAppointments = async () => {
    try {
      const res = await fetch(`${API}/bookings/center/${user._id}`);
      const result = await res.json();
      if (result.message === "success") setAppointments(result.bookings);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadAppointments();
  }, []);

  const togglePhone = (id) => setPhoneOk((prev) => ({ ...prev, [id]: !prev[id] }));

  // Auto-complete suggestions based on typing
  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const candidates = new Set();
    appointments.forEach((appt) => {
      [appt.customerName, appt.treatmentName, appt.doctor, appt.date, appt.customerEmail]
        .filter(Boolean)
        .forEach((val) => {
          const str = String(val);
          if (str.toLowerCase().includes(q)) {
            candidates.add(str);
          }
        });
    });

    return Array.from(candidates).slice(0, 6);
  }, [appointments, searchQuery]);

  // Live filtered appointments
  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return appointments;

    return appointments.filter((appt) =>
      [
        appt.customerName,
        appt.customerEmail,
        appt.treatmentName,
        appt.doctor,
        appt.date,
        appt.time,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [appointments, searchQuery]);

  // When the booking was made: "Today, 10:30 AM" or "2026-11-02, 10:30 AM"
  const formatMadeAt = (value) => {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";

    const pad = (n) => String(n).padStart(2, "0");
    const hour24 = d.getHours();
    const hour12 = hour24 % 12 || 12;
    const timeText = `${hour12}:${pad(d.getMinutes())} ${hour24 >= 12 ? t("pm") : t("am")}`;

    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();

    const dayText = isToday
      ? t("todayWord")
      : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    return `${dayText}${lang === "ar" ? "، " : ", "}${timeText}`;
  };

  const handleEdit = (appt) => {
    navigate("/center/update-appointment", { state: { appointment: appt } });
  };

  const handleCancel = async (appt) => {
    if (!window.confirm(t("confirmCancelAppt"))) return;
    try {
      const res = await fetch(`${API}/bookings/${appt._id}?centerId=${user._id}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (result.message === "success") {
        setAppointments(appointments.filter((a) => a._id !== appt._id));
      } else {
        alert(ts(result.message));
      }
    } catch (error) {
      alert(t("serverError"));
    }
  };

  return (
    <CenterShell active="managementAppointments">
      <img
        src={logoImg}
        alt="HCS Logo"
        className="profile-logo"
        style={{ width: "180px", marginBottom: "10px" }}
      />
      <h2 className="title">
        <MdOutlineMedicalServices /> {t("updateCancelTitle")}
      </h2>

      {/* Search Box with Auto-Complete */}
      <div className="appt-search-wrapper">
        <div className="appt-search-box">
          <FaSearch className="appt-search-icon" />
          <input
            type="text"
            className="appt-search-input"
            value={searchQuery}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSuggestions(true);
            }}
            placeholder={
              lang === "ar"
                ? "ابحث باسم العميل، الخدمة، الطبيب، أو التاريخ..."
                : "Search by customer, service, doctor, or date..."
            }
          />
          {searchQuery && (
            <button
              type="button"
              className="appt-search-clear"
              onClick={() => {
                setSearchQuery("");
                setShowSuggestions(false);
              }}
              aria-label="Clear search"
            >
              <FaTimes />
            </button>
          )}
        </div>

        {showSuggestions && suggestions.length > 0 && (
          <ul className="appt-suggestions-list">
            {suggestions.map((item, idx) => (
              <li
                key={idx}
                className="appt-suggestion-item"
                onMouseDown={() => {
                  setSearchQuery(item);
                  setShowSuggestions(false);
                }}
              >
                <FaSearch className="suggestion-mini-icon" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="appointments-list-container">
        {loading && <p style={{ textAlign: "center" }}>{t("loading")}</p>}

        {!loading && filteredAppointments.length === 0 && (
          <p style={{ textAlign: "center", marginTop: "20px" }}>
            {searchQuery
              ? lang === "ar"
                ? "لا توجد نتائج مطابقة لبحثك."
                : "No matching appointments found."
              : t("noAppointments")}
          </p>
        )}

        {filteredAppointments.map((appt) => {
          const allowed = !!phoneOk[appt._id];

          return (
            <div key={appt._id} className="form-box appointment-card">
              <div className="card-header-info">
                <div className="user-profile-info">
                  <MdAccountCircle size={40} color="#76a37b" />
                  <div>
                    <h3>{appt.customerName}</h3>
                    <span className="email-span">
                      <MdEmail /> {appt.customerEmail}
                    </span>
                  </div>
                </div>
              </div>

              <div className="appointment-details-grid">
                <div className="detail-item">
                  <label>
                    <MdOutlineMedicalServices /> {t("service")}
                  </label>
                  <p>{appt.treatmentName}</p>
                </div>
                <div className="detail-item">
                  <label>
                    <MdAttachMoney /> {t("priceLbl")}
                  </label>
                  <p>
                    {appt.price} {t("omr")}
                  </p>
                </div>
                <div className="detail-item">
                  <label>
                    <FaClock /> {t("dateLbl")}
                  </label>
                  <p>{appt.date}</p>
                </div>
                <div className="detail-item">
                  <label>
                    <FaClock /> {t("timeLbl")}
                  </label>
                  <p>{appt.time}</p>
                </div>
                {appt.doctor && (
                  <div className="detail-item">
                    <label>
                      <MdAccountCircle /> {t("doctorLbl")}
                    </label>
                    <p>{appt.doctor}</p>
                  </div>
                )}
                {appt.createdAt && (
                  <div className="detail-item">
                    <label>
                      <MdEventAvailable /> {t("bookedOn")}
                    </label>
                    <p>{formatMadeAt(appt.createdAt)}</p>
                  </div>
                )}
              </div>

              {/* The customer's permission is taken by phone, outside the website */}
              <label
                style={{
                  margin: "15px 0",
                  padding: "12px 15px",
                  border: `2px solid ${allowed ? "#2e7d32" : "#bbb"}`,
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={allowed}
                  onChange={() => togglePhone(appt._id)}
                  style={{ width: 20, height: 20 }}
                />
                <div>
                  <strong>{t("phonePermission")}</strong>
                  <div style={{ color: "#777", fontSize: "14px" }}>
                    {t("phoneHintCall")}
                  </div>
                </div>
              </label>

              <div className="form-actions card-btns">
                <button
                  className="save-btn edit-btn"
                  disabled={!allowed}
                  style={{ opacity: allowed ? 1 : 0.5 }}
                  onClick={() => handleEdit(appt)}
                >
                  <FaEdit /> {t("edit")}
                </button>
                <button
                  className="save-btn cancel-btn"
                  disabled={!allowed}
                  style={{ opacity: allowed ? 1 : 0.5 }}
                  onClick={() => handleCancel(appt)}
                >
                  <FaTimesCircle /> {t("cancel")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </CenterShell>
  );
}