import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FiCalendar, FiClock, FiMapPin, FiTag, FiActivity, FiCheckCircle, FiArrowLeft, FiAlertTriangle, FiUser,
} from "react-icons/fi";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

// how long the closing animation of the popup lasts (must match the CSS)
const POPUP_CLOSE_MS = 260;

export default function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, ts, isAr } = useLang();

  const { treatment, treatmentId, date, slotStart, doctorName } = location.state || {};

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // "two bookings on the same day" popup
  const [sameDayOpen, setSameDayOpen] = useState(false);
  const [sameDayClosing, setSameDayClosing] = useState(false);
  const closeTimer = useRef(null);
  const primaryBtnRef = useRef(null);

  const tl = (en, ar) => (isAr ? ar : en);
  const popupTitle = tl("Booking not allowed", "لا يمكن إتمام الحجز");
  const sameDayMsg = tl(
    "You already have another booking on this day. Only one booking per day is allowed.",
    "لديك حجز آخر في هذا اليوم. يُسمح بحجز واحد فقط في اليوم."
  );
  const chooseAnotherDay = tl("Choose another day", "اختيار يوم آخر");
  const closeLabel = tl("Close", "إغلاق");

  // closes the popup with its exit animation, then runs "after" (if any)
  const closeSameDay = (after) => {
    if (sameDayClosing) return;
    setSameDayClosing(true);
    closeTimer.current = setTimeout(() => {
      setSameDayOpen(false);
      setSameDayClosing(false);
      if (typeof after === "function") after();
    }, POPUP_CLOSE_MS);
  };

  // clear the timer if the page is left early
  useEffect(() => {
    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    };
  }, []);

  // Esc closes the popup, and the first button gets the focus when it opens
  useEffect(() => {
    if (!sameDayOpen) return;

    if (primaryBtnRef.current) primaryBtnRef.current.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === "Escape") closeSameDay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sameDayOpen, sameDayClosing]);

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

      // The same customer cannot have two bookings on the same day (any center, any treatment).
      // Cancelled bookings are not counted.
      const historyResponse = await fetch(
        `http://localhost:3002/bookings/customer/${encodeURIComponent(user.email)}`
      );
      const history = await historyResponse.json();

      if (!historyResponse.ok || history.message !== "success") {
        setError("checkFailed");
        return;
      }

      const hasSameDayBooking = (history.bookings || []).some(
        (booking) =>
          booking.date === date &&
          !["cancelled", "canceled"].includes(String(booking.status || "").toLowerCase())
      );

      if (hasSameDayBooking) {
        setSameDayClosing(false);
        setSameDayOpen(true);
        return;
      }

      // Keep the selected doctor with the booking details when moving to payment.
      navigate("/customer/payment", {
        state: { treatment, treatmentId, date, slotStart, doctorName },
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
    {
      icon: <FiUser />,
      label: isAr ? "الطبيب" : "Doctor",
      value: doctorName || t("notAvailable"),
    },
    { icon: <FiMapPin />, label: t("location"), value: treatment?.location || t("notAvailable") },
    { icon: <FiTag />, label: t("duration"), value: t("minutes", { n: treatment?.duration || 0 }) },
  ];

  return (
    <CustomerLayout>
      <style>{`
        .sd-overlay {
          position: fixed;
          inset: 0;
          z-index: 10000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(20, 30, 25, 0.45);
          -webkit-backdrop-filter: blur(4px);
          backdrop-filter: blur(4px);
          animation: sd-fade-in 0.25s ease-out both;
        }
        .sd-overlay.sd-closing { animation: sd-fade-out 0.26s ease-in forwards; }

        .sd-card {
          position: relative;
          width: 100%;
          max-width: 420px;
          overflow: hidden;
          text-align: center;
          background: #ffffff;
          color: #2f3d32;
          border-radius: 24px;
          padding: 36px 28px 28px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
          animation: sd-pop-in 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        .sd-overlay.sd-closing .sd-card { animation: sd-pop-out 0.26s ease-in forwards; }

        .sd-icon-wrap {
          position: relative;
          width: 88px;
          height: 88px;
          margin: 0 auto 20px;
        }
        .sd-icon {
          position: relative;
          z-index: 2;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 40px;
          color: #ffffff;
          background: linear-gradient(145deg, #e8795f, #c0392b);
          box-shadow: 0 10px 24px rgba(192, 57, 43, 0.4);
          animation:
            sd-icon-pop 0.6s 0.15s cubic-bezier(0.34, 1.56, 0.64, 1) both,
            sd-shake 0.6s 0.8s ease-in-out;
        }
        .sd-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 3px solid rgba(192, 57, 43, 0.45);
          animation: sd-ripple 2s ease-out infinite;
        }
        .sd-ring.sd-ring-2 { animation-delay: 1s; }

        .sd-title {
          margin: 0 0 8px;
          font-size: 22px;
          font-weight: 800;
          color: #243328;
          animation: sd-up 0.5s 0.25s ease-out both;
        }
        .sd-text {
          margin: 0 0 16px;
          font-size: 15px;
          line-height: 1.7;
          color: #55655a;
          animation: sd-up 0.5s 0.35s ease-out both;
        }
        .sd-date {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 16px;
          margin-bottom: 22px;
          border-radius: 999px;
          background: #fdecea;
          color: #b03a2e;
          font-size: 14px;
          font-weight: 700;
          animation: sd-up 0.5s 0.45s ease-out both;
        }
        .sd-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          animation: sd-up 0.5s 0.55s ease-out both;
        }
        .sd-btn {
          flex: 1 1 140px;
          border: none;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
        }
        .sd-btn:hover { transform: translateY(-2px); }
        .sd-btn:active { transform: scale(0.96); }
        .sd-btn:focus-visible { outline: 3px solid rgba(79, 133, 119, 0.45); outline-offset: 2px; }
        .sd-btn-primary {
          background: #4f8577;
          color: #ffffff;
          box-shadow: 0 6px 16px rgba(79, 133, 119, 0.35);
        }
        .sd-btn-primary:hover { background: #3d6b60; box-shadow: 0 10px 22px rgba(79, 133, 119, 0.45); }
        .sd-btn-secondary { background: #eef2ef; color: #2f3d32; }
        .sd-btn-secondary:hover { background: #dfe8e2; }

        /* the bar that counts down to the automatic close (stops while the mouse is on the card) */
        .sd-timer {
          position: absolute;
          bottom: 0;
          inset-inline-start: 0;
          width: 100%;
          height: 4px;
          background: linear-gradient(90deg, #e8795f, #c0392b);
          transform-origin: left center;
          animation: sd-countdown 8s linear forwards;
        }
        .sd-card[dir="rtl"] .sd-timer { transform-origin: right center; }
        .sd-card:hover .sd-timer { animation-play-state: paused; }

        @keyframes sd-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes sd-fade-out { to { opacity: 0; } }
        @keyframes sd-pop-in {
          0% { opacity: 0; transform: translateY(44px) scale(0.7) rotateX(14deg); }
          100% { opacity: 1; transform: none; }
        }
        @keyframes sd-pop-out {
          to { opacity: 0; transform: translateY(20px) scale(0.9); }
        }
        @keyframes sd-icon-pop {
          from { opacity: 0; transform: scale(0) rotate(-120deg); }
          to { opacity: 1; transform: none; }
        }
        @keyframes sd-shake {
          0%, 100% { transform: translateX(0) rotate(0); }
          20% { transform: translateX(-7px) rotate(-6deg); }
          40% { transform: translateX(7px) rotate(6deg); }
          60% { transform: translateX(-4px) rotate(-3deg); }
          80% { transform: translateX(4px) rotate(3deg); }
        }
        @keyframes sd-ripple {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(1.7); opacity: 0; }
        }
        @keyframes sd-up {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes sd-countdown {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }

        .customer-page.dark .sd-card { background: #1f2822; color: #f4f8f5; }
        .customer-page.dark .sd-title { color: #f4f8f5; }
        .customer-page.dark .sd-text { color: #b9c7bd; }
        .customer-page.dark .sd-date { background: rgba(192, 57, 43, 0.22); color: #ffb4a8; }
        .customer-page.dark .sd-btn-secondary { background: #2f3a33; color: #ffffff; }
        .customer-page.dark .sd-btn-secondary:hover { background: #3a473f; }

        @media (prefers-reduced-motion: reduce) {
          .sd-overlay, .sd-card, .sd-icon, .sd-ring, .sd-title, .sd-text, .sd-date, .sd-actions {
            animation: none !important;
          }
          .sd-timer { display: none; }
          .sd-btn { transition: none; }
        }
      `}</style>

      {/* Two bookings on the same day: popup */}
      {sameDayOpen && (
        <div
          className={`sd-overlay${sameDayClosing ? " sd-closing" : ""}`}
          onClick={() => closeSameDay()}
        >
          <div
            className="sd-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="sd-title"
            aria-describedby="sd-text"
            dir={isAr ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sd-icon-wrap">
              <span className="sd-ring"></span>
              <span className="sd-ring sd-ring-2"></span>
              <div className="sd-icon">
                <FiAlertTriangle />
              </div>
            </div>

            <h2 id="sd-title" className="sd-title">{popupTitle}</h2>
            <p id="sd-text" className="sd-text">{sameDayMsg}</p>

            {date && (
              <div className="sd-date">
                <FiCalendar />
                <bdi>{date}</bdi>
              </div>
            )}

            <div className="sd-actions">
              <button
                type="button"
                ref={primaryBtnRef}
                className="sd-btn sd-btn-primary"
                onClick={() => closeSameDay(() => navigate(-1))}
              >
                {chooseAnotherDay}
              </button>
              <button
                type="button"
                className="sd-btn sd-btn-secondary"
                onClick={() => closeSameDay()}
              >
                {closeLabel}
              </button>
            </div>

            <span className="sd-timer" onAnimationEnd={() => closeSameDay()}></span>
          </div>
        </div>
      )}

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
