import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MdLocationOn } from "react-icons/md";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

export default function TreatmentBooking() {
  const navigate = useNavigate();
  const { treatmentId } = useParams();
  const { t, ts } = useLang();

  const [treatment, setTreatment] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);

  // the customer cannot go back to a month that has already passed
  const atCurrentMonth = year === today.getFullYear() && month === today.getMonth();

  const formatDate = () =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;

  // Convert 24-hour time to 12-hour time for display only.
  const formatTime = (time) => {
    if (!time) return t("na");
    const [hours, minutes] = String(time).split(":");
    const hour = Number(hours);
    if (Number.isNaN(hour)) return time;
    const period = t(hour >= 12 ? "pm" : "am");
    return `${String(hour % 12 || 12).padStart(2, "0")}:${minutes || "00"} ${period}`;
  };

  // Get the selected time slot and its assigned doctor
  const selectedSlotData = availableSlots.find(
    (slot) => slot.start === selectedSlot
  );

  const selectedDoctor = selectedSlotData?.doctor;

  const doctorName =
    typeof selectedDoctor === "string"
      ? selectedDoctor
      : selectedDoctor?.name ||
      selectedDoctor?.doctorName ||
      selectedDoctor?.fullName ||
      "";

  useEffect(() => {
    fetch(`http://localhost:3002/treatments/${treatmentId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.message === "success") setTreatment(data.treatment);
      })
      .catch((error) => console.error("Error loading treatment:", error));
  }, [treatmentId]);

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  function nextMonth() {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
    setSelectedDay(null);
  }

  function prevMonth() {
    if (atCurrentMonth) return;
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
    setSelectedDay(null);
  }

  useEffect(() => {
    setSelectedSlot(null);

    if (!selectedDay || !treatmentId) {
      setAvailableSlots([]);
      return;
    }

    fetch(`http://localhost:3002/treatments/${treatmentId}/availability/${formatDate()}`)
      .then((res) => res.json())
      .then((data) => {
        setAvailableSlots(data.message === "success" && data.open ? data.slots || [] : []);
      })
      .catch((error) => {
        console.error("Error loading available slots:", error);
        setAvailableSlots([]);
      });
  }, [selectedDay, month, year, treatmentId]);

  // today and the past days are closed: booking starts from tomorrow
  function isDisabled(day) {
    const date = new Date(year, month, day);
    const tomorrowStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    return date < tomorrowStart || !treatment?.workDays?.includes(date.getDay());
  }

  async function confirmBooking() {
    if (checking || !selectedDay || !selectedSlot) return;

    setError("");
    setChecking(true);

    try {
      const centerId = treatment?.centerId?._id || treatment?.centerId;

      if (!centerId) {
        setError("missingCenter");
        return;
      }

      const response = await fetch(
        `http://localhost:3002/center/${centerId}`
      );

      const data = await response.json();

      if (!response.ok || data.message !== "success" || !data.center) {
        setError("checkFailed");
        return;
      }

      if (data.center.isBlocked === true) {
        setError("centerBlocked");
        return;
      }

      navigate("/customer/booking-confirmation", {
        state: {
          treatment,
          treatmentId,
          date: formatDate(),
          slotStart: selectedSlot,
          doctorName,
        },
      });

    } catch (error) {
      setError("checkFailed");
    } finally {
      setChecking(false);
    }
  }

  const calendarDays = [];

  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(<span key={"empty" + i}></span>);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(
      <span
        key={day}
        className={
          "calendar-day" +
          (selectedDay === day ? " selected" : "") +
          (isDisabled(day) ? " disabled" : "")
        }
        onClick={() => !isDisabled(day) && setSelectedDay(day)}
      >
        {day}
      </span>
    );
  }

  return (
    <CustomerLayout>
      <div className="booking-content">
        <h1>{t("treatmentBooking")}</h1>

        <div className="booking-description-card">
          <img src={treatment?.image || "/logo.png"} alt={treatment?.name || "Treatment"} />
          <p dir="auto">{treatment?.description || t("noDescription")}</p>
        </div>

        <div className="booking-details-row">
          <div className="booking-info-card">
            <p><strong>{treatment?.name || treatment?.trName}</strong></p>
            <p>{t("priceC")} <span>{treatment?.price} {t("omr")}</span></p>
            <p>{t("duration")}: {t("minutes", { n: treatment?.duration ?? "" })}</p>
            <div className="booking-location">
              <MdLocationOn />
              <p>{t("locationC")} {treatment?.location || t("notAvailable")}</p>
            </div>
          </div>

          <div className="booking-date-card">
            <h3>{t("selectDate")}</h3>

            <div className="booking-month">
              <IoIosArrowBack
                onClick={prevMonth}
                style={atCurrentMonth ? { opacity: 0.3, cursor: "not-allowed" } : undefined}
              />
              <span>{t(`m${month + 1}`)} {year}</span>
              <IoIosArrowForward onClick={nextMonth} />
            </div>

            <div className="calendar-grid">
              {[0, 1, 2, 3, 4, 5, 6].map((d) => <span key={d}>{t(`d${d}`)}</span>)}
              {calendarDays}
            </div>

            {selectedDay && (
              <div className="booking-time-slots">
                <h3>{t("selectTime")}</h3>

                {availableSlots.length > 0 ? (
                  availableSlots.map((slot, index) => (
                    <button
                      key={index}
                      type="button"
                      className={selectedSlot === slot.start ? "selected" : ""}
                      disabled={slot.booked}
                      onClick={() => !slot.booked && setSelectedSlot(slot.start)}
                      style={
                        slot.booked
                          ? {
                            backgroundColor: "#e0e0e0",
                            color: "#888",
                            borderColor: "#ccc",
                            cursor: "not-allowed",
                            opacity: 0.7,
                          }
                          : {}
                      }
                      title={t(slot.booked ? "alreadyBooked" : "available")}
                    >
                      {formatTime(slot.start)} {slot.booked ? `(${t("booked")})` : ""}
                    </button>
                  ))
                ) : (
                  <p>{t("noSlots")}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="booking-error-alert" role="alert">
            <span className="booking-error-icon">⚠</span>
            <span>{ts(t(error))}</span>
          </div>
        )}

        <button
          className="booking-btn"
          onClick={confirmBooking}
          disabled={!selectedDay || !selectedSlot || checking}
        >
          {t(checking ? "confirming" : "confirmBooking")}
        </button>

        <button className="booking-btn" onClick={() => navigate(-1)}>
          {t("back")}
        </button>
      </div>
    </CustomerLayout>
  );
}