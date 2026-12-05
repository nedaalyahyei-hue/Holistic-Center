import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { MdLocationOn } from "react-icons/md";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import logo from "../../assets/logo.png";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();

  const { treatment, treatmentId, date, slotStart } =
    location.state || {};

  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handlePayment = async () => {
    if (saving || paymentSuccess) return;

    setError("");

    if (!treatmentId || !date || !slotStart) {
      setError("Booking details are missing.");
      return;
    }

    if (!agreed) {
      setError("Please agree to the payment policy.");
      return;
    }

    if (cardNumber.length !== 16) {
      setError("Please enter a valid 16-digit card number.");
      return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate)) {
      setError("Please enter expiry date in MM/YY format.");
      return;
    }

    if (cvv.length !== 3) {
      setError("Please enter a valid CVV.");
      return;
    }

    if (!cardName.trim()) {
      setError("Please enter the cardholder name.");
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user?.email) {
      setError("Please login first.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("http://localhost:3002/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          treatmentId,
          date,
          slotStart,
          customerName: user.username,
          customerEmail: user.email,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.message !== "success") {
        setError(data.message || "Booking failed. Please try again.");
        return;
      }

      setPaymentSuccess(true);

    } catch (err) {
      console.error("Booking error:", err);
      setError("Unable to complete payment. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout>
    {(saving || paymentSuccess) && (
  <div className="payment-status-overlay">
    <div className="payment-status-popup">
      {saving ? (
        <>
          <div className="payment-spinner"></div>
          <h2>Processing Payment...</h2>
          <p>Please wait.</p>
        </>
      ) : (
        <>
          <div className="payment-success-icon">✓</div>
          <h2>Payment Successful!</h2>
          <p>Your booking has been confirmed.</p>
          <button
            className="pay-btn"
            onClick={() =>
              navigate("/customer/history", { replace: true })
            }
          >
            Manage Booking
          </button>
        </>
      )}
    </div>
  </div>
)}

      <div className="payment-content">
        <h1>Treatment Payment</h1>
        <div className="payment-policy">
          <p>I agree to be on date for my appointment and refunds follow the center’s policy, and are processed manually at center.</p>
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
        </div>
        <div className="payment-box">
          <div className="payment-left">
            <div className="payment-logo-row"><img src={logo} alt="logo" /><h3>Holistic Centers</h3></div>
            <div className="payment-treatment-card">
              <p>
                <strong>{treatment?.name || treatment?.trName}</strong>
              </p>
              <p>Center: {treatment?.centerName || "Unknown Center"}</p>
              <p>Price: {treatment?.price} OMR</p>
              <p>Duration: {treatment?.duration} minutes</p>
              <div className="payment-location">
                <MdLocationOn />
                <p>Location: {treatment?.location || "Not available"}</p>
              </div>
              <hr />
              <div className="payment-total"><strong>Total</strong><strong>{Number(treatment?.price || 0).toFixed(3)} OMR</strong></div>
            </div>
          </div>
          <div className="payment-right">
            <h3>Pay With Card</h3>
            <label>Card Information</label>
            <input
              type="text"
              placeholder="Card Number"
              className="payment-input"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, ""))}
              maxLength={16}
              inputMode="numeric"
            />
            <div className="payment-small-inputs">
              <input
                type="text"
                placeholder="MM / YY"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                maxLength={5}
              />

              <input
                type="password"
                placeholder="CVV"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, ""))}
                maxLength={3}
                inputMode="numeric"
              />
            </div>
            <label>Name on Card</label>
            <input
              type="text"
              placeholder="Full Name"
              className="payment-input"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
            />
            {error && <p style={{ color: "red" }}>{error}</p>}

            <button
              className="pay-btn"
              onClick={handlePayment}
              disabled={saving}
            >
              {saving
                ? "Processing..."
                : `Pay ${Number(treatment?.price || 0).toFixed(3)} OMR`}
            </button>
            <button
              className="cancel-btn"
              onClick={() => navigate(-1)}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
