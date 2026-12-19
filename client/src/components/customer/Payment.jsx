import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { MdLocationOn } from "react-icons/md";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import logo from "../../assets/logo.png";
import { useLang } from "./customerLang";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, ts } = useLang();

  const { treatment, treatmentId, date, slotStart } = location.state || {};

  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const amount = Number(treatment?.price || 0).toFixed(3);

  const handlePayment = async () => {
    if (saving || paymentSuccess) return;

    setError("");

    if (!treatmentId || !date || !slotStart) return setError("missingBooking");
    if (!agreed) return setError("agreePolicy");
    if (cardNumber.length !== 16) return setError("invalidCard");
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiryDate)) return setError("invalidExpiry");
    if (cvv.length !== 3) return setError("invalidCvv");
    if (!cardName.trim()) return setError("enterCardName");
    if (
      cardName.trim().length < 2 ||
      cardName.trim().length > 100 ||
      !/^\p{L}[\p{L}\p{M}]*(?:[ '\u2019-]\p{L}[\p{L}\p{M}]*)*$/u.test(cardName.trim())
    ) {
      return setError("invalidCardName");
    }

    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (!user?.email) return setError("loginFirst");

    setSaving(true);

    try {
      const response = await fetch("http://localhost:3002/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        setError(data.message || "bookingFailed");
        return;
      }

      setPaymentSuccess(true);
    } catch (err) {
      console.error("Booking error:", err);
      setError("paymentFailed");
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
                <h2>{t("processingPayment")}</h2>
                <p>{t("pleaseWait")}</p>
              </>
            ) : (
              <>
                <div className="payment-success-icon">✓</div>
                <h2>{t("paymentSuccess")}</h2>
                <p>{t("bookingConfirmed")}</p>
                <button className="pay-btn" onClick={() => navigate("/customer/history", { replace: true })}>
                  {t("manageBooking")}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="payment-content">
        <h1>{t("treatmentPayment")}</h1>
        <div className="payment-policy">
          <p>{t("paymentPolicy")}</p>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        </div>
        <div className="payment-box">
          <div className="payment-left">
            <div className="payment-logo-row"><img src={logo} alt="logo" /><h3>{t("holisticCenters")}</h3></div>
            <div className="payment-treatment-card">
              <p><strong>{treatment?.name || treatment?.trName}</strong></p>
              <p>{t("centerC")} {treatment?.centerName || t("unknownCenter")}</p>
              <p>{t("priceC")} {treatment?.price} {t("omr")}</p>
              <p>{t("duration")}: {t("minutes", { n: treatment?.duration ?? "" })}</p>
              <div className="payment-location">
                <MdLocationOn />
                <p>{t("locationC")} {treatment?.location || t("notAvailable")}</p>
              </div>
              <hr />
              <div className="payment-total"><strong>{t("total")}</strong><strong>{amount} {t("omr")}</strong></div>
            </div>
          </div>
          <div className="payment-right">
            <h3>{t("payWithCard")}</h3>
            <label>{t("cardInfo")}</label>
            <input
              type="text"
              placeholder={t("cardNumber")}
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
            <label>{t("nameOnCard")}</label>
            <input
              type="text"
              placeholder={t("fullName")}
              className="payment-input"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
            />
            {error && <p style={{ color: "red" }}>{ts(t(error))}</p>}

            <button className="pay-btn" onClick={handlePayment} disabled={saving}>
              {saving ? t("processing") : t("pay", { amount })}
            </button>
            <button className="cancel-btn" onClick={() => navigate(-1)} disabled={saving}>
              {t("cancel")}
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}