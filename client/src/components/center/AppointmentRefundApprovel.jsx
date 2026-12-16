import React, { useState, useEffect, useMemo } from "react";
import "./AppointmentRefundApproval.css";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import CenterShell from "./CenterShell";
import { useLang } from "./centerLang";

const API = "http://localhost:3002";
const EVERY_MS = 4000; // new requests show up by themselves

// time the refund request was created (falls back to the _id timestamp)
const getCreatedTs = (req) => {
  const ts = new Date(req.createdAt).getTime();
  if (!isNaN(ts)) return ts;
  if (req._id) return parseInt(String(req._id).substring(0, 8), 16) * 1000;
  return 0;
};

// time of the appointment itself (date + time), supports 10:30 and 10:30 AM/PM
const getApptTs = (req) => {
  if (!req.bookingDate) return NaN;
  let base;
  const parts = String(req.bookingDate).split("-").map(Number);
  if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
    base = new Date(parts[0], parts[1] - 1, parts[2]);
  } else {
    base = new Date(req.bookingDate);
  }
  if (isNaN(base.getTime())) return NaN;

  const m = String(req.bookingTime || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (m) {
    let h = Number(m[1]);
    const min = Number(m[2]);
    const p = m[3] ? m[3].toLowerCase() : "";
    if (p === "pm" && h < 12) h += 12;
    if (p === "am" && h === 12) h = 0;
    base.setHours(h, min, 0, 0);
  }
  return base.getTime();
};

export default function AppointmentRefundApproval() {
  const navigate = useNavigate();
  const { t, ts, lang } = useLang();

  const [refundRequests, setRefundRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("newest");

  const user = JSON.parse(localStorage.getItem("user"));

  const loadRefunds = async () => {
    try {
      const res = await fetch(`${API}/refunds/center/${user._id}`);
      const result = await res.json();
      if (result.message === "success") {
        // keep the cards that were just answered (they disappear after 3 seconds),
        // and show every request that still needs an answer
        setRefundRequests((prev) => {
          const answered = prev.filter((r) => r.status !== "pending");
          const answeredIds = new Set(answered.map((r) => r._id));
          const pending = result.refunds.filter(
            (r) => r.status === "pending" && !answeredIds.has(r._id)
          );
          return [...pending, ...answered];
        });
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return undefined;
    }

    loadRefunds();
    const timer = setInterval(loadRefunds, EVERY_MS);
    return () => clearInterval(timer);
  }, []);

  // sorted requests (answered cards keep following the same sorting)
  const sortedRequests = useMemo(() => {
    const list = [...refundRequests];
    const now = Date.now();

    switch (sortBy) {
      case "oldest":
        return list.sort((a, b) => getCreatedTs(a) - getCreatedTs(b));
      case "amountLow":
        return list.sort((a, b) => Number(a.amount) - Number(b.amount));
      case "amountHigh":
        return list.sort((a, b) => Number(b.amount) - Number(a.amount));
      case "nearest":
        // upcoming first (nearest to farthest), then past ones (latest to oldest), invalid dates last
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
  }, [refundRequests, sortBy]);

  const handleAction = async (id, actionType) => {
    const question = actionType === "approved" ? t("confirmApprove") : t("confirmReject");
    if (!window.confirm(question)) return;

    try {
      const res = await fetch(`${API}/refunds/${id}/decision`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: actionType === "approved" }),
      });
      const result = await res.json();

      if (result.message !== "success") {
        alert(ts(result.message));
        return;
      }

      // the red circle in the menu updates right away
      window.dispatchEvent(new Event("refunds-changed"));

      // show the result message, then remove the card
      setRefundRequests((prev) =>
        prev.map((req) => (req._id === id ? { ...req, status: actionType } : req))
      );
      setTimeout(() => {
        setRefundRequests((prev) => prev.filter((req) => req._id !== id));
      }, 3000);
    } catch (error) {
      alert(t("serverError"));
    }
  };

  return (
    <CenterShell active="refundRequests">
      <img src={logoImg} alt="Logo" className="profile-logo"
        style={{ width: "180px", marginBottom: "10px" }} />
      <h2 className="title">{t("refundTitle")}</h2>

      {/* Sort filter */}
      <div className="refund-sort-bar">
        <label htmlFor="refundSort">{lang === "ar" ? "ترتيب حسب:" : "Sort by:"}</label>
        <select
          id="refundSort"
          className="refund-sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="newest">{lang === "ar" ? "الأحدث طلبًا" : "Newest request"}</option>
          <option value="oldest">{lang === "ar" ? "الأقدم طلبًا" : "Oldest request"}</option>
          <option value="nearest">{lang === "ar" ? "الموعد الأقرب" : "Nearest appointment"}</option>
          <option value="amountLow">{lang === "ar" ? "المبلغ: من الأقل للأعلى" : "Amount: low to high"}</option>
          <option value="amountHigh">{lang === "ar" ? "المبلغ: من الأعلى للأقل" : "Amount: high to low"}</option>
        </select>
      </div>

      <div className="requests-container">
        {loading && <p>{t("loading")}</p>}

        {sortedRequests.map((request) => (
          <div key={request._id} className="refund-card-wrapper">
            {request.status === "pending" ? (
              <div className="refund-card">
                <div className="request-info">
                  <div className="patient-name">{request.customerName}</div>
                  <div className="service-name">
                    {request.treatmentName} - <span className="price-text-highlight">{request.amount} {t("omr")}</span>
                  </div>
                  <div className="refund-reason">
                    {t("apptC")} {request.bookingDate} {request.bookingTime}
                  </div>
                  <div className="refund-reason">{t("reasonC")} {request.reason}</div>
                </div>
                <div className="approval-actions">
                  <button className="approve-btn" onClick={() => handleAction(request._id, "approved")}>
                    <FaCheckCircle /> {t("approve")}
                  </button>
                  <button className="reject-btn" onClick={() => handleAction(request._id, "rejected")}>
                    <FaTimesCircle /> {t("reject")}
                  </button>
                </div>
              </div>
            ) : (
              <div className={`status-message-box ${request.status}`}>
                {request.status === "approved" ? t("approvedMsg") : t("rejectedMsg")}
              </div>
            )}
          </div>
        ))}

        {!loading && sortedRequests.length === 0 && (
          <p className="no-requests">{t("noPending")}</p>
        )}
      </div>
    </CenterShell>
  );
}