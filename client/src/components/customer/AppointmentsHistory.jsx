import React, { useState, useEffect, useMemo, useRef } from "react";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { FaRegStar, FaStar, FaDownload, FaCheckCircle } from "react-icons/fa";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useLang } from "./customerLang";

// time the booking was created (falls back to the _id timestamp)
const getCreatedTs = (booking) => {
  const ts = new Date(booking.createdAt).getTime();
  if (!Number.isNaN(ts)) return ts;
  if (booking._id) return parseInt(String(booking._id).substring(0, 8), 16) * 1000;
  return 0;
};

// time of the appointment itself (date + start time)
const getApptTs = (booking) => {
  if (!booking.date) return NaN;
  return new Date(`${booking.date}T${booking.slotStart || booking.time || "00:00"}`).getTime();
};

// Detect whether the appointment has already ended.
const isAppointmentFinished = (booking) => {
  const startTs = getApptTs(booking);
  if (Number.isNaN(startTs)) return false;

  const endTime = booking.slotEnd || booking.endTime || booking.end;
  let endTs = NaN;
  if (endTime) {
    endTs = new Date(`${booking.date}T${endTime}`).getTime();
  } else {
    const duration = Number(booking.durationMinutes ?? booking.duration ?? booking.treatmentDuration);
    if (Number.isFinite(duration) && duration > 0) endTs = startTs + duration * 60 * 1000;
  }
  return (Number.isNaN(endTs) ? startTs : endTs) < Date.now();
};

// local date as YYYY-MM-DD, and the first day a customer is allowed to choose (tomorrow)
const toDateStr = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const getTomorrowStr = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toDateStr(d);
};

export default function AppointmentsHistory({ embedded = false }) {
  const { t, ts, isAr } = useLang();
  const tl = (en, ar) => (isAr ? ar : en);

  const [bookings, setBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [slots, setSlots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Cancel & Refund Request
  const [refundingId, setRefundingId] = useState(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundSaving, setRefundSaving] = useState(false);
  const [refundError, setRefundError] = useState("");
  const [refunds, setRefunds] = useState([]);

  // Review
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState("");

  // In-page success message (replaces the browser alert)
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef(null);

  const showNotice = (message) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(""), 2500);
  };

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
  }, []);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  // the new date of an edited booking must be tomorrow or later
  const minDate = getTomorrowStr();
  const pastDateMsg = tl(
    "Please choose a date from tomorrow onwards.",
    "اختر تاريخاً ابتداءً من الغد."
  );
  const pickDateMsg = tl(
    "Select a new date to see the available times.",
    "اختر تاريخاً جديداً لتظهر الأوقات المتاحة."
  );
  const reviewAfterMsg = tl(
    "You can write a review after your appointment ends.",
    "يمكنك كتابة تعليق بعد انتهاء موعدك."
  );

  const formatTime = (time) => {
    if (!time) return t("na");
    const [hours, minutes] = String(time).split(":");
    const hour = Number(hours);
    if (Number.isNaN(hour)) return time;
    const period = hour >= 12 ? t("pm") : t("am");
    const displayHour = hour % 12 || 12;
    return `${String(displayHour).padStart(2, "0")}:${minutes || "00"} ${period}`;
  };

  const translateStatus = (status) => {
    const normalized = String(status || "").toLowerCase();
    const keys = {
      pending: "status_pending",
      approved: "status_approved",
      rejected: "status_rejected",
      cancelled: "status_cancelled",
      canceled: "status_cancelled",
      confirmed: "status_confirmed",
    };
    return keys[normalized] ? t(keys[normalized]) : (status || t("na"));
  };

  const loadBookings = async () => {
    if (!user?.email) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(
        `http://localhost:3002/bookings/customer/${encodeURIComponent(user.email)}`
      );
      const data = await response.json();
      if (data.message === "success") setBookings(data.bookings || []);
    } catch (err) {
      console.error("Error loading bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadRefunds = async () => {
    if (!user?.email) return;
    try {
      const response = await fetch(
        `http://localhost:3002/refunds/customer/${encodeURIComponent(user.email)}`
      );
      const data = await response.json();
      if (data.message === "success") setRefunds(data.refunds || []);
    } catch (err) {
      console.error("Error loading refunds:", err);
    }
  };

  useEffect(() => {
    loadBookings();
    loadRefunds();
  }, []);

  useEffect(() => {
    const markRefundNotificationsRead = async () => {
      if (!user?.email) return;
      try {
        const response = await fetch(
          `http://localhost:3002/notifications/customer/${encodeURIComponent(user.email)}`
        );
        const data = await response.json();
        if (data.message === "success") {
          const unread = (data.notifications || []).filter(
            (notification) => notification.type === "refund" && !notification.isRead
          );
          await Promise.all(
            unread.map((notification) =>
              fetch(`http://localhost:3002/notifications/${notification._id}/read`, {
                method: "PUT",
              }).then((res) => {
                if (!res.ok) throw new Error("Failed to mark notification as read");
                return res.json();
              }).then((result) => {
                if (result.message !== "success") {
                  throw new Error("Failed to mark notification as read");
                }
              })
            )
          );
          window.dispatchEvent(new Event("refundNotificationsRead"));
        }
      } catch (err) {
        console.error("Error marking refund notifications as read:", err);
      }
    };
    markRefundNotificationsRead();
  }, []);

  const startEdit = (booking) => {
    if (isAppointmentFinished(booking)) return;
    setEditingId(booking._id);
    // keep the old date only if it is still a future day; otherwise the customer must choose a new one
    setEditDate(booking.date >= getTomorrowStr() ? booking.date : "");
    setEditSlot("");
    setSlots([]);
    setError("");
  };

  useEffect(() => {
    if (!editingId) return;

    // no times for an empty date, today, or a past day
    if (!editDate || editDate < getTomorrowStr()) {
      setSlots([]);
      setEditSlot("");
      return;
    }

    const booking = bookings.find((b) => b._id === editingId);
    if (!booking?.treatmentId) return;
    setSlots([]);
    setEditSlot("");
    fetch(`http://localhost:3002/treatments/${booking.treatmentId}/availability/${editDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.message === "success" && data.open) setSlots(data.slots || []);
        else setSlots([]);
      })
      .catch((err) => console.error(err));
  }, [editingId, editDate]);

  const saveChanges = async () => {
    if (!editDate || !editSlot || saving) return;

    // today and past days are not allowed (the date box can also be typed by hand)
    if (editDate < getTomorrowStr()) {
      setError(pastDateMsg);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch(`http://localhost:3002/bookings/${editingId}/customer-edit`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerEmail: user.email, date: editDate, slotStart: editSlot }),
      });
      const data = await response.json();
      if (!response.ok || data.message !== "success") {
        setError(data.message ? ts(data.message) : t("updateBookingFailed"));
        return;
      }
      setEditingId(null);
      setEditSlot("");
      await loadBookings();
    } catch (err) {
      console.error(err);
      setError(t("unableUpdateBooking"));
    } finally {
      setSaving(false);
    }
  };

  const submitRefundRequest = async () => {
    const refundBooking = bookings.find((booking) => booking._id === refundingId);
    if (!refundingId || !refundReason.trim() || refundSaving ||
        !refundBooking || isAppointmentFinished(refundBooking)) return;
    setRefundSaving(true);
    setRefundError("");
    try {
      const response = await fetch("http://localhost:3002/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: refundingId, customerEmail: user.email, reason: refundReason.trim() }),
      });
      const data = await response.json();
      if (!response.ok || data.message !== "success") {
        setRefundError(data.message ? ts(data.message) : t("refundFailed"));
        return;
      }
      showNotice(t("cancelRefundSuccess"));
      await loadRefunds();
      setRefundingId(null);
      setRefundReason("");
    } catch (err) {
      console.error("Refund request error:", err);
      setRefundError(t("refundFailed"));
    } finally {
      setRefundSaving(false);
    }
  };

  const submitReview = async () => {
    if (reviewSaving || !reviewingId) return;

    // a review can be written only after the appointment has ended
    const reviewBooking = bookings.find((booking) => booking._id === reviewingId);
    if (!reviewBooking || !isAppointmentFinished(reviewBooking)) {
      setReviewError(reviewAfterMsg);
      return;
    }

    if (!reviewRating) {
      setReviewError(t("selectRating"));
      return;
    }
    if (!reviewComment.trim()) {
      setReviewError(t("writeReviewFirst"));
      return;
    }
    setReviewSaving(true);
    setReviewError("");
    try {
      const response = await fetch("http://localhost:3002/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: reviewingId,
          customerEmail: user.email,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || data.message !== "success") {
        setReviewError(data.message ? ts(data.message) : t("reviewFailed"));
        return;
      }
      showNotice(t("thankReviewNotice"));
      setReviewingId(null);
      setReviewRating(0);
      setReviewComment("");
    } catch (err) {
      console.error("Review Error:", err);
      setReviewError(t("reviewFailed"));
    } finally {
      setReviewSaving(false);
    }
  };

  const getBookingRefunds = (booking) => refunds.filter((refund) => {
    const bookingId = typeof refund.bookingId === "object" ? refund.bookingId?._id : refund.bookingId;
    return String(bookingId) === String(booking._id);
  });

  const visibleBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = bookings.filter((booking) =>
      (booking.centerName || "").toLowerCase().includes(q) ||
      (booking.treatmentName || "").toLowerCase().includes(q)
    );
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
          if (Number.isNaN(ta) && Number.isNaN(tb)) return 0;
          if (Number.isNaN(ta)) return 1;
          if (Number.isNaN(tb)) return -1;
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
  }, [bookings, searchTerm, sortBy]);

  const downloadReport = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(22);
    doc.setTextColor(79, 133, 119);
    doc.text(t("reportSystemTitle"), 148, 20, { align: "center" });
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text(t("reportTitle"), 148, 30, { align: "center" });
    doc.setFontSize(11);
    doc.text(`${t("customerName")} ${user?.username || t("na")}`, 14, 45);
    doc.text(`${t("reportDate")} ${new Date().toLocaleDateString(isAr ? "ar-OM" : "en-GB")}`, 14, 53);
    doc.text(`${t("totalBookings")} ${bookings.length}`, 14, 61);
    autoTable(doc, {
      startY: 70,
      head: [[
        t("reportNumber"), t("reportCenter"), t("reportTreatment"), t("reportDateColumn"),
        t("reportTime"), t("reportPrice"), t("reportBookingStatus"), t("reportRefundStatus"),
      ]],
      body: bookings.map((booking, index) => [
        index + 1,
        booking.centerName || t("unknownCenter"),
        booking.treatmentName || t("na"),
        booking.date,
        formatTime(booking.slotStart || booking.time),
        booking.price ?? t("na"),
        translateStatus(booking.status),
        getBookingRefunds(booking).map((refund) => translateStatus(refund.status)).join(", ") || t("noRefundRequest"),
      ]),
      headStyles: { fillColor: [79, 133, 119], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [240, 247, 243] },
      styles: { fontSize: 10, cellPadding: 4 },
    });
    doc.save(t("reportFileName"));
  };

  const content = (
    <div className="history-content" dir={isAr ? "rtl" : "ltr"}>
      {notice && (
        <div role="status" aria-live="polite" onClick={() => setNotice("")} style={{
          position: "fixed", inset: 0, background: "rgba(0, 0, 0, 0.35)", display: "flex",
          alignItems: "center", justifyContent: "center", zIndex: 9999,
        }}>
          <div style={{ background: "#fff", borderRadius: "16px", padding: "30px 40px", textAlign: "center", boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)", maxWidth: "90%" }}>
            <FaCheckCircle size={56} color="#2e7d32" />
            <p style={{ margin: "15px 0 0", fontSize: "20px", fontWeight: "bold", color: "#2e7d32" }}>{notice}</p>
          </div>
        </div>
      )}

      <h1>{t("manageBooking")}</h1>
      <button type="button" className="download-report-btn" onClick={downloadReport} disabled={loading || bookings.length === 0}>
        <FaDownload /> {t("downloadReport")}
      </button>
      <input
        type="text"
        placeholder={t("searchBookings")}
        aria-label={t("searchBookings")}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="booking-search-input"
      />

      <div className="booking-sort-bar">
        <label htmlFor="bookingSort">{t("sortBy")}</label>
        <select id="bookingSort" className="booking-sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="newest">{t("newestBooked")}</option>
          <option value="oldest">{t("oldestBooked")}</option>
          <option value="nearest">{t("nearestAppointment")}</option>
          <option value="priceLow">{t("priceLowToHigh")}</option>
          <option value="priceHigh">{t("priceHighToLow")}</option>
        </select>
      </div>

      {loading ? (
        <p>{t("loadingBookings")}</p>
      ) : bookings.length === 0 ? (
        <p>{t("noBookings")}</p>
      ) : visibleBookings.length === 0 ? (
        <p>{t("noMatching")}</p>
      ) : (
        visibleBookings.map((booking) => {
          const bookingRefunds = getBookingRefunds(booking);
          const hasPendingRefund = bookingRefunds.some((refund) => refund.status?.toLowerCase() === "pending");
          const isCancelled = booking.status === "cancelled" || booking.status === "canceled";
          const appointmentFinished = isAppointmentFinished(booking);
          return (
            <div className="history-wrapper" key={booking._id}>
              <h2>{t("orderSummary")}</h2>
              <div className="history-card">
                <p><strong>{t("centerC")}</strong> {booking.centerName || t("unknownCenter")}</p>
                <p><strong>{booking.treatmentName}</strong></p>
                <p>{t("dateC")} {booking.date}</p>
                <p>{t("timeC")} {formatTime(booking.slotStart || booking.time)}</p>
                <p>{t("priceC")} <span>{booking.price} {t("omr")}</span></p>
                {isCancelled && <p>{t("bookingStatus")} <strong>{t("status_cancelled")}</strong></p>}
                {bookingRefunds.map((refund) => (
                  <p key={refund._id}>{t("refundStatus")} <strong>{translateStatus(refund.status)}</strong></p>
                ))}

                {!isCancelled && editingId !== booking._id && (
                  <>
                    {appointmentFinished && (
                      <p className="appointment-finished-message" role="status">
                        {t("appointmentFinished")}
                      </p>
                    )}
                    <div className="history-card-actions">
                      <button
                        className="history-btn"
                        disabled={appointmentFinished}
                        title={appointmentFinished ? t("appointmentFinished") : undefined}
                        onClick={() => startEdit(booking)}
                        style={appointmentFinished ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                      >
                        {t("editBooking")}
                      </button>
                      <button
                        className="history-btn"
                        disabled={appointmentFinished || hasPendingRefund}
                        title={appointmentFinished ? t("appointmentFinished") : undefined}
                        onClick={() => {
                          if (appointmentFinished || hasPendingRefund) return;
                          setRefundingId(booking._id);
                          setRefundReason("");
                          setRefundError("");
                        }}
                        style={appointmentFinished || hasPendingRefund ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                      >
                        {hasPendingRefund ? t("refundPending") : t("requestRefund")}
                      </button>
                      <button
                        className="history-btn"
                        disabled={!appointmentFinished}
                        title={!appointmentFinished ? reviewAfterMsg : undefined}
                        onClick={() => {
                          if (!appointmentFinished) return;
                          setReviewingId(booking._id);
                        }}
                        style={!appointmentFinished ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                      >
                        {t("writeReview")}
                      </button>
                    </div>
                    {!appointmentFinished && (
                      <p style={{ fontSize: "13px", color: "#777", margin: "8px 0 0" }}>
                        {reviewAfterMsg}
                      </p>
                    )}
                  </>
                )}
              </div>

              {editingId === booking._id && !isCancelled ? (
                <div className="history-card history-edit-card">
                  <h3>{t("editBooking")}</h3>
                  <p>{t("selectNewDate")}</p>
                  <input
                    type="date"
                    aria-label={t("selectNewDate")}
                    value={editDate}
                    min={minDate}
                    onChange={(e) => {
                      setEditDate(e.target.value);
                      setError("");
                    }}
                  />
                  {editDate && editDate < minDate && (
                    <p style={{ color: "red" }}>{pastDateMsg}</p>
                  )}
                  <p>{t("selectNewTime")}</p>
                  <div className="booking-time-slots">
                    {!editDate ? (
                      <p>{pickDateMsg}</p>
                    ) : editDate < minDate ? null : slots.length === 0 ? (
                      <p>{t("noTimeSlots")}</p>
                    ) : slots.map((slot) => {
                      const isCurrentSlot = editDate === booking.date && slot.start === booking.slotStart;
                      const unavailable = slot.booked && !isCurrentSlot;
                      return (
                        <button key={slot.start} type="button" disabled={unavailable} className={editSlot === slot.start ? "selected" : ""} onClick={() => setEditSlot(slot.start)} style={unavailable ? { backgroundColor: "#e0e0e0", color: "#888", cursor: "not-allowed" } : {}}>
                          {formatTime(slot.start)}{unavailable ? ` ${t("bookedSlot")}` : ""}
                        </button>
                      );
                    })}
                  </div>
                  {error && <p style={{ color: "red" }}>{error}</p>}
                  <div className="history-edit-actions">
                    <button className="history-btn" onClick={saveChanges} disabled={!editSlot || saving}>{saving ? t("saving") : t("saveChanges")}</button>
                    <button className="history-btn" onClick={() => setEditingId(null)} disabled={saving}>{t("back")}</button>
                  </div>
                </div>
              ) : (
                !isCancelled && refundingId === booking._id && (
                  <div className="history-card history-edit-card">
                    <h3>{t("requestCancelRefundTitle")}</h3>
                    <p>{t("reason")}</p>
                    <textarea value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder={t("reasonPlaceholder")} rows={4} style={{ width: "100%", padding: "12px", borderRadius: "8px", border: "1px solid #76a37b", boxSizing: "border-box", resize: "vertical" }} />
                    {refundError && <p style={{ color: "red" }}>{refundError}</p>}
                    <div className="history-edit-actions">
                      <button className="history-btn" onClick={submitRefundRequest} disabled={!refundReason.trim() || refundSaving}>{refundSaving ? t("submitting") : t("submitRequest")}</button>
                      <button className="history-btn" onClick={() => { setRefundingId(null); setRefundReason(""); setRefundError(""); }} disabled={refundSaving}>{t("back")}</button>
                    </div>
                  </div>
                )
              )}

              {reviewingId === booking._id && (
                <div className="history-card history-edit-card">
                  <h3>{t("writeReview")}</h3>
                  <div className="rating-stars">
                    {[1, 2, 3, 4, 5].map((star) => star <= reviewRating ? (
                      <FaStar key={star} className="star-icon active-star" onClick={() => setReviewRating(star)} />
                    ) : (
                      <FaRegStar key={star} className="star-icon" onClick={() => setReviewRating(star)} />
                    ))}
                  </div>
                  <textarea className="review-textarea" placeholder={t("shareExperience")} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} />
                  {reviewError && <p style={{ color: "red" }}>{reviewError}</p>}
                  <div className="history-card-actions">
                    <button className="history-btn" disabled={reviewSaving} onClick={submitReview}>{reviewSaving ? t("sending") : t("sendReview")}</button>
                    <button className="history-btn" onClick={() => { setReviewingId(null); setReviewRating(0); setReviewComment(""); setReviewError(""); }}>{t("back")}</button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );

  return embedded ? content : <CustomerLayout>{content}</CustomerLayout>;
}