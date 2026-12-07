import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiTag,
  FiActivity,
  FiCheckCircle,
  FiArrowLeft,
} from "react-icons/fi";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();

  const { treatment, treatmentId, date, slotStart } = location.state || {};

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Convert 24-hour time to 12-hour time with AM/PM for display only.
  const formatTime = (time) => {
    if (!time) return "N/A";

    const [hours, minutes] = String(time).split(":");
    const hour = Number(hours);

    if (Number.isNaN(hour)) return time;

    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${String(displayHour).padStart(2, "0")}:${minutes || "00"} ${period}`;
  };

  const confirmBooking = async () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!user?.email) {
    setError("Please login first to book an appointment.");
    return;
  }

  if (!treatmentId || !date || !slotStart) {
    setError("Booking details are missing.");
    return;
  }

  setError("");
  setSaving(true);

  try {
    const centerId = treatment?.centerId?._id || treatment?.centerId;

    if (!centerId) {
      setError("Center details are missing.");
      return;
    }

    const response = await fetch(
      `http://localhost:3002/center/${centerId}`
    );

    const data = await response.json();

    if (!response.ok || data.message !== "success" || !data.center) {
      setError("Unable to check center availability.");
      return;
    }

    if (data.center.isBlocked === true) {
      setError(
        "This center is temporarily unavailable for bookings. Please try again later."
      );
      return;
    }

    navigate("/customer/payment", {
      state: {
        treatment,
        treatmentId,
        date,
        slotStart,
      },
    });

  } catch (err) {
    setError("Unable to check center availability. Please try again.");
  } finally {
    setSaving(false);
  }
};
  
  return (
    <CustomerLayout>
      <div className="booking-content confirm-page-wrapper">
        <div className="confirm-header">
          <span className="confirm-badge">Booking Summary</span>
          <h1>Confirm Your Appointment</h1>
          <p className="confirm-subtitle">
            Please review your session details before proceeding to payment
          </p>
        </div>

        <div className="confirm-ticket-card">
          {/* Top Highlight Banner */}
          <div className="confirm-ticket-top">
            <div className="confirm-treatment-icon">
              <FiActivity />
            </div>
            <div>
              <span className="confirm-label">Selected Treatment</span>
              <h2 className="confirm-treatment-name">
                {treatment?.name || treatment?.trName || "Wellness Session"}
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
            <div className="confirm-detail-item">
              <div className="detail-icon">
                <FiCalendar />
              </div>
              <div className="detail-text">
                <span>Date</span>
                <strong>{date || "Not selected"}</strong>
              </div>
            </div>

            <div className="confirm-detail-item">
              <div className="detail-icon">
                <FiClock />
              </div>
              <div className="detail-text">
                <span>Time</span>
                <strong>{formatTime(slotStart)}</strong>
              </div>
            </div>

            <div className="confirm-detail-item">
              <div className="detail-icon">
                <FiMapPin />
              </div>
              <div className="detail-text">
                <span>Location</span>
                <strong>{treatment?.location || "Not available"}</strong>
              </div>
            </div>

            <div className="confirm-detail-item">
              <div className="detail-icon">
                <FiTag />
              </div>
              <div className="detail-text">
                <span>Duration</span>
                <strong>{treatment?.duration || 0} minutes</strong>
              </div>
            </div>
          </div>

          {/* Total Price Footer */}
          <div className="confirm-price-box">
            <span>Total Amount</span>
            <div className="confirm-price-value">
              {treatment?.price ?? 0} <small>OMR</small>
            </div>
          </div>

          {error && <div className="confirm-error-msg">{error}</div>}

          {/* Action Buttons */}
          <div className="confirm-actions">
            <button
              className="confirm-btn-secondary"
              onClick={() => navigate(-1)}
              disabled={saving}
            >
              <FiArrowLeft />
              <span>Back</span>
            </button>

            <button
              className="confirm-btn-primary"
              onClick={confirmBooking}
              disabled={saving}
            >
              <FiCheckCircle />
              <span>{saving ? "Confirming..." : "Confirm & Pay"}</span>
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}