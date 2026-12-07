import React, { useState, useEffect } from "react";
import "./UpdateAppointment.css";
import { FaCalendarAlt, FaSave } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import CenterShell from "./CenterShell";
import { useLang } from "./centerLang";

const API = "http://localhost:3002";

export default function UpdateAppointment() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, ts } = useLang();
  const appointment = location.state?.appointment;

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState([]);
  const [check, setCheck] = useState({
    status: "idle",
    key: "",
    vars: null,
    raw: "",
  });

  // Use the browser's local date rather than UTC.
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  useEffect(() => {
    if (!appointment) {
      navigate("/center/management-appointment");
    }
  }, [appointment, navigate]);

  // Load available slots whenever the selected date changes.
  useEffect(() => {
    if (!selectedDate || !appointment?.treatmentId) {
      setSlots([]);
      setSelectedSlot(null);
      return undefined;
    }

    const controller = new AbortController();

    const loadAvailability = async () => {
      setCheck({
        status: "checking",
        key: "checking",
        vars: null,
        raw: "",
      });
      setSlots([]);
      setSelectedSlot(null);

      try {
        const params = new URLSearchParams({
          bookingId: appointment._id,
        });

        const res = await fetch(
          `${API}/treatments/${appointment.treatmentId}/availability/${selectedDate}?${params.toString()}`,
          { signal: controller.signal }
        );
        const data = await res.json();

        if (!res.ok || data.message !== "success") {
          setCheck({
            status: "error",
            key: "",
            vars: null,
            raw: data.message || "serverError",
          });
          return;
        }

        if (!data.open) {
          setCheck({
            status: "error",
            key: "closedDay",
            vars: null,
            raw: "",
          });
          return;
        }

        const availableSlots = Array.isArray(data.slots) ? data.slots : [];
        setSlots(availableSlots);

        if (availableSlots.length === 0) {
          setCheck({
            status: "error",
            key: "slotGone",
            vars: null,
            raw: "",
          });
          return;
        }

        setCheck({
          status: "idle",
          key: "selectTime",
          vars: null,
          raw: "",
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          setCheck({
            status: "error",
            key: "serverError",
            vars: null,
            raw: "",
          });
        }
      }
    };

    loadAvailability();

    return () => controller.abort();
  }, [selectedDate, appointment]);

  const handleDateChange = (e) => {
    const date = e.target.value;
    setSelectedDate(date);
    setSelectedSlot(null);
    setSlots([]);

    if (!date) {
      setCheck({ status: "idle", key: "", vars: null, raw: "" });
      return;
    }

    if (date < today) {
      setCheck({ status: "error", key: "", vars: null, raw: "Invalid date" });
      return;
    }

    // Older/test bookings may not have a treatment linked to them.
    // They can still update the date, but cannot select a new time.
    if (!appointment?.treatmentId) {
      setCheck({ status: "ok", key: "", vars: null, raw: "" });
    }
  };

  const handleSlotSelect = (slot) => {
    if (slot.booked) return;

    setSelectedSlot(slot);
    setCheck({
      status: "ok",
      key: "available",
      vars: {
        start: slot.start,
        end: slot.end,
        doctor: slot.doctor,
      },
      raw: "",
    });
  };

  const handleSave = async () => {
    if (!selectedDate) {
      alert(t("selectDate"));
      return;
    }

    if (check.status !== "ok") return;

    if (appointment.treatmentId && !selectedSlot) {
      alert(t("selectTime") || "Please select an available time.");
      return;
    }

    try {
      const body = {
        date: selectedDate,
        centerId: user?._id,
      };

      // Send the selected start time so the server can update the slot,
      // end time, and doctor together with the date.
      if (appointment.treatmentId && selectedSlot) {
        body.slotStart = selectedSlot.start;
      }

      const res = await fetch(`${API}/bookings/${appointment._id}/date`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await res.json();

      if (res.ok && result.message === "success") {
        alert(t("dateUpdated"));
        navigate("/center/management-appointment");
      } else {
        alert(ts(result.message) || result.message || t("serverError"));
      }
    } catch (error) {
      alert(t("serverError"));
    }
  };

  if (!appointment) return null;

  const checkColor =
    check.status === "ok"
      ? "#2e7d32"
      : check.status === "error"
        ? "#c0392b"
        : "#777";

  const checkText = check.key
    ? t(check.key, check.vars)
    : check.raw
      ? ts(check.raw)
      : "";

  const isArabic = localStorage.getItem("centerLang") === "ar";

  return (
    <CenterShell active="managementAppointments">
      <img
        src={logoImg}
        alt="HCS Logo"
        className="profile-logo"
        style={{ width: "180px", marginBottom: "10px" }}
      />

      <h2 className="title">
        <FaCalendarAlt /> {t("updateApptTitle")}
      </h2>

      <div
        className="form-box"
        style={{ maxWidth: "450px", marginBottom: "20px" }}
      >
        <p style={{ marginBottom: "8px" }}>
          <strong>{t("customerC")}</strong> {appointment.customerName}
        </p>
        <p style={{ marginBottom: "8px" }}>
          <strong>{t("serviceC")}</strong> {appointment.treatmentName}
        </p>
        {appointment.doctor && (
          <p style={{ marginBottom: "8px" }}>
            <strong>{t("doctorC")}</strong> {appointment.doctor}
          </p>
        )}
        <p style={{ marginBottom: "8px" }}>
          <strong>{t("timeC")}</strong> {appointment.time}
        </p>
        <p style={{ marginBottom: "8px" }}>
          <strong>{t("priceC")}</strong> {appointment.price} {t("omr")}
        </p>
        <p style={{ marginBottom: "0" }}>
          <strong>{t("currentDate")}</strong> {appointment.date}
        </p>
      </div>

      <div className="form-box" style={{ maxWidth: "450px" }}>
        <div className="form-group">
          <label className="card-label">
            <FaCalendarAlt /> {t("newDate")}
          </label>

          <input
            type="date"
            className="styled-input"
            min={today}
            value={selectedDate}
            onChange={handleDateChange}
          />

          <p className="hint-text">{t("hintDate")}</p>
        </div>

        {appointment.treatmentId && selectedDate && (
          <div className="form-group" style={{ marginTop: "16px" }}>
            <label className="card-label">
              {isArabic ? "الأوقات المتاحة" : "Available time slots"}
            </label>

            {check.status === "checking" && (
              <p style={{ color: "#777", marginTop: "8px" }}>
                {t("checking")}
              </p>
            )}

            {check.status === "error" && checkText && (
              <p
                style={{
                  color: checkColor,
                  marginTop: "8px",
                  fontSize: "14px",
                }}
              >
                {checkText}
              </p>
            )}

            {check.status !== "checking" &&
              check.status !== "error" &&
              slots.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
                    gap: "10px",
                    marginTop: "10px",
                  }}
                >
                  {slots.map((slot, index) => {
                    const isSelected =
                      selectedSlot?.start === slot.start &&
                      selectedSlot?.end === slot.end;

                    return (
                      <button
                        key={`${slot.start}-${slot.end}-${index}`}
                        type="button"
                        disabled={slot.booked}
                        onClick={() => handleSlotSelect(slot)}
                        style={{
                          padding: "12px 8px",
                          borderRadius: "8px",
                          border: isSelected
                            ? "2px solid #2e7d32"
                            : "1px solid #ccc",
                          background: slot.booked
                            ? "#eeeeee"
                            : isSelected
                              ? "#e8f5e9"
                              : "#fff",
                          color: slot.booked ? "#999" : "#333",
                          cursor: slot.booked ? "not-allowed" : "pointer",
                          opacity: slot.booked ? 0.65 : 1,
                        }}
                      >
                        <span style={{ display: "block", fontWeight: 600 }}>
                          {slot.start} - {slot.end}
                        </span>

                        {slot.doctor && (
                          <span
                            style={{
                              display: "block",
                              fontSize: "12px",
                              marginTop: "4px",
                            }}
                          >
                            {slot.doctor}
                          </span>
                        )}

                        {slot.booked && (
                          <span
                            style={{
                              display: "block",
                              fontSize: "11px",
                              marginTop: "4px",
                            }}
                          >
                            {isArabic ? "محجوز" : "Booked"}
                          </span>
                        )}

                        {isSelected && (
                          <span
                            style={{
                              display: "block",
                              fontSize: "11px",
                              marginTop: "4px",
                              color: "#2e7d32",
                            }}
                          >
                            {isArabic ? "تم الاختيار" : "Selected"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

            {selectedSlot && check.status === "ok" && (
              <p
                style={{
                  color: "#2e7d32",
                  marginTop: "10px",
                  fontSize: "14px",
                }}
              >
                {checkText}
              </p>
            )}

            {!selectedSlot &&
              check.status === "idle" &&
              slots.length > 0 && (
                <p style={{ color: "#777", marginTop: "8px", fontSize: "13px" }}>
                  {isArabic
                    ? "اختاري الوقت المناسب من الأوقات المتاحة أعلاه."
                    : "Choose one of the available time slots above."}
                </p>
              )}
          </div>
        )}

        {!appointment.treatmentId && checkText && (
          <p
            style={{
              color: checkColor,
              marginTop: "8px",
              fontSize: "14px",
            }}
          >
            {checkText}
          </p>
        )}

        <div className="form-actions">
          <button
            className="save-btn"
            onClick={handleSave}
            disabled={check.status !== "ok"}
            style={{ opacity: check.status === "ok" ? 1 : 0.5 }}
          >
            <FaSave /> {t("saveNewDate")}
          </button>

          <button
            className="save-btn cancel-btn"
            onClick={() => navigate("/center/management-appointment")}
          >
            {t("cancel")}
          </button>
        </div>
      </div>
    </CenterShell>
  );
}
