import React, { useState, useEffect } from "react";
import "./Center.css";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import CenterShell from "./CenterShell";
import Toast from "./Toast";
import { useLang } from "./centerLang";

const API = "http://localhost:3002";

const thStyle = { padding: "10px", textAlign: "center", borderBottom: "2px solid #79A99D", color: "#34483D" };
const tdStyle = { padding: "10px", textAlign: "center", borderBottom: "1px solid #eee" };
const boxStyle = { background: "#fff", padding: "22px", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.07)", marginBottom: "20px" };

const inRange = (d, from, to) => !!d && d >= from && d <= to;

// groups bookings by a key: { name, count, revenue }
const groupBy = (list, keyOf) => {
  const map = new Map();
  list.forEach((b) => {
    const key = keyOf(b);
    if (!key) return;
    const row = map.get(key) || { name: key, count: 0, revenue: 0 };
    row.count += 1;
    row.revenue += Number(b.price) || 0;
    map.set(key, row);
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
};

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function CenterReport() {
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const user = JSON.parse(localStorage.getItem("user"));

  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(`${today.slice(0, 4)}-01-01`);
  const [to, setTo] = useState(today);

  const [data, setData] = useState({ bookings: [], feedbacks: [], refunds: [] });
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [toast, setToast] = useState({ text: "", type: "error" });

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    const load = async () => {
      try {
        const [b, f, r] = await Promise.all([
          fetch(`${API}/bookings/center/${user._id}`).then((x) => x.json()),
          fetch(`${API}/feedback/center/${user._id}`).then((x) => x.json()),
          fetch(`${API}/refunds/center/${user._id}`).then((x) => x.json()),
        ]);
        setData({
          bookings: b.message === "success" ? b.bookings : [],
          feedbacks: f.message === "success" ? f.feedbacks : [],
          refunds: r.message === "success" ? r.refunds : [],
        });
      } catch (error) {
        setToast({ text: t("serverError"), type: "error" });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const generate = () => {
    if (!from || !to || from > to) {
      setToast({ text: t("errReportDates"), type: "error" });
      return;
    }

    // a booking cancelled by an approved refund is not counted as revenue
    const inPeriod = data.bookings.filter((b) => inRange(b.date, from, to));
    const active = inPeriod.filter((b) => b.status !== "cancelled");

    const reviews = data.feedbacks.filter((f) => inRange(String(f.createdAt || "").slice(0, 10), from, to));
    const avgRating = reviews.length
      ? (reviews.reduce((s, f) => s + Number(f.rate), 0) / reviews.length).toFixed(1)
      : "—";

    const refunds = data.refunds.filter((r) => inRange(r.bookingDate, from, to));
    const refundedAmount = refunds
      .filter((r) => r.status === "approved")
      .reduce((s, r) => s + (Number(r.amount) || 0), 0);

    setReport({
      from,
      to,
      generatedAt: new Date().toLocaleString(lang === "ar" ? "ar-OM" : "en-GB"),
      totalBookings: active.length,
      revenue: active.reduce((s, b) => s + (Number(b.price) || 0), 0),
      reviewsCount: reviews.length,
      avgRating,
      rfApproved: refunds.filter((r) => r.status === "approved").length,
      rfRejected: refunds.filter((r) => r.status === "rejected").length,
      rfPending: refunds.filter((r) => r.status === "pending").length,
      refundedAmount,
      byService: groupBy(active, (b) => b.treatmentName),
      byDoctor: groupBy(active, (b) => b.doctor),
    });
  };

  const downloadCsv = () => {
    if (!report) return;
    const lines = [
      [t("reportTitle"), user.username],
      [t("reportPeriod"), `${report.from} → ${report.to}`],
      [],
      [t("reportBookings"), report.totalBookings],
      [t("revenueLbl"), report.revenue],
      [t("reports_reviews"), report.reviewsCount],
      [t("reportAvgRating"), report.avgRating],
      [t("rfApproved"), report.rfApproved],
      [t("rfRejected"), report.rfRejected],
      [t("rfPending"), report.rfPending],
      [t("reportRefundedAmount"), report.refundedAmount],
      [],
      [t("reportByService")],
      [t("service"), t("bookings"), t("revenueCol")],
      ...report.byService.map((r) => [r.name, r.count, r.revenue]),
      [],
      [t("reportByDoctor")],
      [t("doctorCol"), t("bookings"), t("revenueCol")],
      ...report.byDoctor.map((r) => [r.name, r.count, r.revenue]),
    ];
    const csv = "\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${report.from}_${report.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stat = (label, value) => (
    <div style={{ flex: "1 1 160px", background: "#F5F8F5", borderRadius: 12, padding: 14, textAlign: "center" }}>
      <div style={{ color: "#64756B", fontSize: 13 }}>{label}</div>
      <div style={{ color: "#34483D", fontWeight: "bold", fontSize: 22 }}>{value}</div>
    </div>
  );

  const renderTable = (title, firstCol, rows) => (
    <div style={boxStyle}>
      <h3 style={{ color: "#34483D", marginTop: 0 }}>{title}</h3>
      {rows.length === 0 ? (
        <p style={{ color: "#777" }}>{t("noReportData")}</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, textAlign: "start" }}>{firstCol}</th>
                <th style={thStyle}>{t("bookings")}</th>
                <th style={thStyle}>{t("revenueCol")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td style={{ ...tdStyle, textAlign: "start", fontWeight: "bold" }}>{r.name}</td>
                  <td style={tdStyle}>{r.count}</td>
                  <td style={tdStyle}>{r.revenue} {t("omr")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <CenterShell active="report">
      <style>{`@media print {
        .cs-sidebar, .cs-backdrop, .topbar, .no-print { display: none !important; }
        .content-wrapper { margin: 0 !important; width: 100% !important; }
      }`}</style>

      <Toast text={toast.text} type={toast.type} onClose={() => setToast({ text: "", type: toast.type })} />

      <img src={logoImg} alt="HCS Logo" className="profile-logo"
        style={{ width: "180px", marginBottom: "10px" }} />
      <h2 className="title">{t("reportTitle")}</h2>

      <div className="no-print" style={{ ...boxStyle, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
        <div className="filter-item">
          <label>{t("reportFrom")}</label>
          <input type="date" className="styled-date-input" value={from} max={to}
            onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="filter-item">
          <label>{t("reportTo")}</label>
          <input type="date" className="styled-date-input" value={to} min={from}
            onChange={(e) => setTo(e.target.value)} />
        </div>
        <button type="button" className="save-btn" onClick={generate} disabled={loading}
          style={{ padding: "11px 18px" }}>
          {t("generateReport")}
        </button>
      </div>

      {report && (
        <>
          <div style={boxStyle}>
            <h3 style={{ color: "#34483D", marginTop: 0 }}>{user.username}</h3>
            <p style={{ color: "#64756B", margin: "0 0 14px" }}>
              {t("reportPeriod")}: <strong>{report.from}</strong> → <strong>{report.to}</strong>
              {" · "}{t("generatedOn")} {report.generatedAt}
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {stat(t("reportBookings"), report.totalBookings)}
              {stat(t("revenueLbl"), `${report.revenue} ${t("omr")}`)}
              {stat(t("reportAvgRating"), `${report.avgRating} (${report.reviewsCount})`)}
              {stat(t("reportRefundedAmount"), `${report.refundedAmount} ${t("omr")}`)}
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
              {stat(t("rfApproved"), report.rfApproved)}
              {stat(t("rfRejected"), report.rfRejected)}
              {stat(t("rfPending"), report.rfPending)}
            </div>
          </div>

          {renderTable(t("reportByService"), t("service"), report.byService)}
          {renderTable(t("reportByDoctor"), t("doctorCol"), report.byDoctor)}

          <div className="no-print form-actions" style={{ display: "flex", gap: 15 }}>
            <button type="button" className="save-btn" style={{ flex: 1 }} onClick={() => window.print()}>
              {t("printReport")}
            </button>
            <button type="button" className="save-btn" style={{ flex: 1 }} onClick={downloadCsv}>
              {t("downloadCsv")}
            </button>
          </div>
        </>
      )}
    </CenterShell>
  );
}