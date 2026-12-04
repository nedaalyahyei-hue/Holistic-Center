import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();

  const { treatment, treatmentId, date, slotStart } =
    location.state || {};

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

  const confirmBooking = () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user?.email) {
      setError("Please login first to book an appointment.");
      return;
    }

    if (!treatmentId || !date || !slotStart) {
      setError("Booking details are missing.");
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
  };
  
  return (
    <CustomerLayout>
      <div className="booking-content">
        <h1>Confirm Booking</h1>

        <div className="confirm-card">
          <p>
            <strong>Treatment:</strong>{" "}
            {treatment?.name || treatment?.trName}
          </p>

          <p>
            <strong>Location:</strong>{" "}
            {treatment?.location || "Not available"}
          </p>

          <p>
            <strong>Date:</strong> {date}
          </p>

          <p>
            <strong>Time:</strong> {formatTime(slotStart)}
          </p>

          <p>
            <strong>Duration:</strong> {treatment?.duration} minutes
          </p>

          <p>
            <strong>Price:</strong> {treatment?.price} OMR
          </p>
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button
          className="booking-btn"
          onClick={confirmBooking}
          disabled={saving}
        >
          {saving ? "Confirming..." : "Confirm Booking"}
        </button>

        <button
          className="booking-btn"
          onClick={() => navigate(-1)}
          disabled={saving}
        >
          Back
        </button>
      </div>
    </CustomerLayout>
  );
}
