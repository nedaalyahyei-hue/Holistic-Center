import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { FiCalendar, FiClock, FiMapPin, FiTag, FiActivity, FiCheckCircle, FiArrowLeft } from "react-icons/fi";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, ts } = useLang();

  const { treatment, treatmentId, date, slotStart } = location.state || {};

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Convert 24-hour time to 12-hour time for display only.
  const formatTime = (time) => {
    if (!time) return t("na");
    const [hours, minutes] = String(time).split(":");
    const hour = Number(hours);
    if (Number.isNaN(hour)) return time;
    const period = t(hour >= 12 ? "pm" : "am");
    return `${String(hour % 12 || 12).padStart(2, "0")}:${minutes || "00"} ${period}`;
  };

  const confirmBooking = async () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user?.email) {
      setError("loginToBook");
      return;
    }

    if (!treatmentId || !date || !slotStart) {
      setError("missingBooking");
      return;
    }

    setError("");
    setSaving(true);

    try {
      const centerId = treatment?.centerId?._id || treatment?.centerId;

      if (!centerId) {
        setError("missingCenter");
        return;
      }

      const response = await fetch(`http://localhost:3002/center/${centerId}`);
      const data = await response.json();

      if (!response.ok || data.message !== "success" || !data.center) {
        setError("checkFailed");
        return;
      }

      if (data.center.isBlocked === true) {
        setError("centerBlocked");
        return;
      }

      navigate("/customer/payment", {
        state: { treatment, treatmentId, date, slotStart },
      });
    } catch (err) {
      setError("checkFailed");
    } finally {
      setSaving(false);
    }
  };

  const details = [
    { icon: <FiCalendar />, label: t("date"), value: date || t("notSelected") },
    { icon: <FiClock />, label: t("time"), value: formatTime(slotStart) },
    { icon: <FiMapPin />, label: t("location"), value: treatment?.location || t("notAvailable") },
    { icon: <FiTag />, label: t("duration"), value: t("minutes", { n: treatment?.duration || 0 }) },
  ];

  return (
    <CustomerLayout>
      <div className="booking-content confirm-page-wrapper">
        <div className="confirm-header">
          <span className="confirm-badge">{t("bookingSummary")}</span>
          <h1>{t("confirmAppointment")}</h1>
          <p className="confirm-subtitle">{t("reviewDetails")}</p>
        </div>

        <div className="confirm-ticket-card">
          {/* Top Highlight Banner */}
          <div className="confirm-ticket-top">
            <div className="confirm-treatment-icon">
              <FiActivity />
            </div>
            <div>
              <span className="confirm-label">{t("selectedTreatment")}</span>
              <h2 className="confirm-treatment-name">
                {treatment?.name || treatment?.trName || t("wellnessSession")}
              </h2>
            </div>
          </div>

          {/* Ticket Divider with Cutout Circles */}
          <div className="confirm-ticket-divider">
            <span className="notch notch-left"></span>
            <div className="dashed-line"></div>
            <span className="notch notch-right"></span>
          </div>

          {/* Grid Details */}
          <div className="confirm-details-grid">
            {details.map((item) => (
              <div className="confirm-detail-item" key={item.label}>
                <div className="detail-icon">{item.icon}</div>
                <div className="detail-text">
                  <span>{item.label}</span>
                  <strong><bdi>{item.value}</bdi></strong>
                </div>
              </div>
            ))}
          </div>

          {/* Total Price Footer */}
          <div className="confirm-price-box">
            <span>{t("totalAmount")}</span>
            <div className="confirm-price-value">
              {treatment?.price ?? 0} <small>{t("omr")}</small>
            </div>
          </div>

          {error && <div className="confirm-error-msg">{ts(t(error))}</div>}

          {/* Action Buttons */}
          <div className="confirm-actions">
            <button className="confirm-btn-secondary" onClick={() => navigate(-1)} disabled={saving}>
              <FiArrowLeft />
              <span>{t("back")}</span>
            </button>

            <button className="confirm-btn-primary" onClick={confirmBooking} disabled={saving}>
              <FiCheckCircle />
              <span>{t(saving ? "confirming" : "confirmPay")}</span>
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}