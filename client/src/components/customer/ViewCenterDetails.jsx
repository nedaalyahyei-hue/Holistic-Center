import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

// texts of this page (the same en / ar idea as customerLang)
const TX = {
  en: {
    chooseBranch: "Choose a branch",
    noTreatmentsBranch: "No treatments are available in this branch yet.",
  },
  ar: {
    chooseBranch: "اختر الفرع",
    noTreatmentsBranch: "لا توجد علاجات في هذا الفرع حالياً.",
  },
};

// compares branch names without caring about spaces or letter case
const normName = (value) => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
const cleanName = (value) => String(value || "").replace(/\s+/g, " ").trim();

export default function CenterDetails() {
  const { centerId } = useParams();
  const { t, ts, lang } = useLang();
  const [searchParams] = useSearchParams();

  const [center, setCenter] = useState(null);
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // the branch the customer came for (from the map or from the center card), if any
  const [selectedKey, setSelectedKey] = useState(normName(searchParams.get("branch")));

  const tx = (key) => (TX[lang] || TX.en)[key] ?? TX.en[key] ?? key;

  useEffect(() => {
    if (!centerId) {
      setError("selectCenterFirst");
      setLoading(false);
      return;
    }

    const loadCenter = async () => {
      try {
        const response = await fetch(
          `http://localhost:3002/customer/centers/${centerId}/treatments`
        );

        const data = await response.json();

        if (!response.ok || data.message !== "success") {
          throw new Error(data.message || "loadCenterFailed");
        }

        setCenter(data.center);
        setTreatments(data.treatments || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadCenter();
  }, [centerId]);

  // every branch of the center: the branches saved in the profile + the branches used by the treatments
  const branches = useMemo(() => {
    const map = new Map();
    ((center && center.locations) || []).forEach((l) => {
      const key = normName(l.name);
      if (key && !map.has(key)) map.set(key, cleanName(l.name));
    });
    treatments.forEach((item) => {
      const key = normName(item.location);
      if (key && !map.has(key)) map.set(key, cleanName(item.location));
    });
    return [...map].map(([key, name]) => ({ key, name }));
  }, [center, treatments]);

  // if the wanted branch does not exist, the first branch is used
  const activeKey = branches.some((b) => b.key === selectedKey)
    ? selectedKey
    : branches.length > 0
      ? branches[0].key
      : "";
  const activeBranch = branches.find((b) => b.key === activeKey) || null;

  // only the treatments of the chosen branch (a treatment without a branch stays visible everywhere)
  const visibleTreatments = useMemo(() => {
    if (branches.length <= 1) return treatments;
    return treatments.filter((item) => {
      const key = normName(item.location);
      return !key || key === activeKey;
    });
  }, [treatments, branches, activeKey]);

  const errorText = ["selectCenterFirst", "loadCenterFailed"].includes(error)
    ? t(error)
    : ts(error);

  return (
    <CustomerLayout>
      <style>{`
        .cd-branches {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          align-items: center;
          gap: 10px;
          margin: 0 auto 22px;
        }
        .cd-branches-label {
          width: 100%;
          text-align: center;
          font-size: 14px;
          font-weight: 600;
        }
        .cd-branch-btn {
          border: 1px solid #4f8577;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.85);
          color: #2f3d32;
          padding: 8px 18px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }
        .cd-branch-btn:hover { background: #d6f0de; }
        .cd-branch-btn.cd-active {
          background: #4f8577;
          color: #fff;
        }
        .customer-page.dark .cd-branch-btn { background: rgba(32, 36, 33, 0.95); color: #fff; }
        .customer-page.dark .cd-branch-btn.cd-active { background: #4f8577; }
        .cd-empty { text-align: center; }
      `}</style>

      <div className="center-details-page">
        {loading && <p>{t("loadingCenter")}</p>}

        {error && <p>{errorText}</p>}

        {!loading && !error && center && (
          <>
            <div className="center-details-logo-box">
              <img src={center.image || "/logo.png"} alt={center.centerName} />
              <h2>{center.centerName}</h2>
              <p>
                {activeBranch
                  ? `📍 ${activeBranch.name}`
                  : center.location || t("noLocation")}
              </p>
            </div>

            {branches.length > 1 && (
              <div className="cd-branches" role="tablist" aria-label={tx("chooseBranch")}>
                <span className="cd-branches-label">{tx("chooseBranch")}</span>
                {branches.map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    role="tab"
                    aria-selected={b.key === activeKey}
                    className={`cd-branch-btn${b.key === activeKey ? " cd-active" : ""}`}
                    onClick={() => setSelectedKey(b.key)}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            )}

            <div className="treatment-list">
              {visibleTreatments.length === 0 ? (
                <p className="cd-empty">
                  {branches.length > 1 ? tx("noTreatmentsBranch") : t("noTreatments")}
                </p>
              ) : (
                visibleTreatments.map((item) => (
                  <div className="treatment-card" key={item._id}>
                    <img src={item.image || "/logo.png"} alt={item.name || item.trName} />

                    <div className="treatment-info">
                      <p>{item.name || item.trName}</p>
                      <span>{item.price} {t("omr")}</span>
                    </div>

                    <Link to={`/customer/appointment-book/${item._id}`}>
                      <button type="button">{t("details")}</button>
                    </Link>
                  </div>
                ))
              )}
            </div>

            <div className="reviews-section">
              <h3>{t("customerReviews")}</h3>
              <div className="reviews-box">
                <p>{t("noReviews")}</p>
              </div>
            </div>
          </>
        )}
      </div>
    </CustomerLayout>
  );
}