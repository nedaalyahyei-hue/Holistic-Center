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


const getCreatedTs = (appt) => {
  const t = new Date(appt.createdAt).getTime();
  if (!isNaN(t)) return t;
  if (appt._id) return parseInt(String(appt._id).substring(0, 8), 16) * 1000;
  return 0;
};


const getApptTs = (appt) => {
  if (!appt.date) return NaN;
  let base;
  const parts = String(appt.date).split("-").map(Number);
  if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
    base = new Date(parts[0], parts[1] - 1, parts[2]);
  } else {
    base = new Date(appt.date);
  }
  if (isNaN(base.getTime())) return NaN;

  const m = String(appt.time || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM|ص|م)?/i);
  if (m) {
    let h = Number(m[1]);
    const min = Number(m[2]);
    const p = m[3] ? m[3].toLowerCase() : "";
    if ((p === "pm" || p === "م") && h < 12) h += 12;
    if ((p === "am" || p === "ص") && h === 12) h = 0;
    base.setHours(h, min, 0, 0);
  }
  return base.getTime();
};


const isExpired = (appt) => {
  let ts = getApptTs(appt);
  if (isNaN(ts)) return false;
  const hasTime = /\d{1,2}:\d{2}/.test(String(appt.time || ""));
  if (!hasTime) ts += 24 * 60 * 60 * 1000 - 1;
  return ts < Date.now();
};

export default function UpdateandCancelAppointment() {
  const navigate = useNavigate();
  const { t, ts, lang } = useLang();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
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

 
  const sortedAppointments = useMemo(() => {
    const list = [...filteredAppointments];
    const now = Date.now();

    switch (sortBy) {
      case "oldest":
        return list.sort((a, b) => getCreatedTs(a) - getCreatedTs(b));
      case "priceLow":
        return list.sort((a, b) => Number(a.price) - Number(b.price));
      case "priceHigh":
        return list.sort((a, b) => Number(b.price) - Number(a.price));
      case "nearest":
      
        return list.sort((a, b) => {
          const ta = getApptTs(a);
          const tb = getApptTs(b);
          if (isNaN(ta) && isNaN(tb)) return 0;
          if (isNaN(ta)) return 1;
          if (isNaN(tb)) return -1;
          const aUp = ta >= now;
          const bUp = tb >= now;
          if (aUp && bUp) return ta - tb;
          if (aUp !== bUp) return aUp ? -1 : 1;
          return tb - ta;
        });
      case "newest":
      default:
        return list.sort((a, b) => getCreatedTs(b) - getCreatedTs(a));
    }
  }, [filteredAppointments, sortBy]);

  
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

      {/* Sort filter */}
      <div className="appt-sort-bar">
        <label htmlFor="apptSort">{lang === "ar" ? "ترتيب حسب:" : "Sort by:"}</label>
        <select
          id="apptSort"
          className="appt-sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="newest">{lang === "ar" ? "الأحدث حجزًا" : "Newest booked"}</option>
          <option value="oldest">{lang === "ar" ? "الأقدم حجزًا" : "Oldest booked"}</option>
          <option value="nearest">{lang === "ar" ? "الموعد الأقرب" : "Nearest appointment"}</option>
          <option value="priceLow">{lang === "ar" ? "السعر: من الأقل للأعلى" : "Price: low to high"}</option>
          <option value="priceHigh">{lang === "ar" ? "السعر: من الأعلى للأقل" : "Price: high to low"}</option>
        </select>
      </div>

      <div className="appointments-list-container">
        {loading && <p style={{ textAlign: "center" }}>{t("loading")}</p>}

        {!loading && sortedAppointments.length === 0 && (
          <p style={{ textAlign: "center", marginTop: "20px" }}>
            {searchQuery
              ? lang === "ar"
                ? "لا توجد نتائج مطابقة لبحثك."
                : "No matching appointments found."
              : t("noAppointments")}
          </p>
        )}

        {sortedAppointments.map((appt) => {
          const expired = isExpired(appt);
          const allowed = !expired && !!phoneOk[appt._id];

          return (
            <div
              key={appt._id}
              className="form-box appointment-card"
              style={expired ? { opacity: 0.85 } : undefined}
            >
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
                {expired && (
                  <span
                    style={{
                      background: "#fdecea",
                      color: "#c62828",
                      border: "1px solid #c62828",
                      borderRadius: "20px",
                      padding: "4px 12px",
                      fontSize: "14px",
                      fontWeight: "bold",
                      alignSelf: "flex-start",
                    }}
                  >
                    {lang === "ar" ? "انتهى الموعد" : "Appointment ended"}
                  </span>
                )}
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
              {!expired && (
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
              )}

              {!expired && (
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
              )}
            </div>
          );
        })}
      </div>
    </CenterShell>
  );
}