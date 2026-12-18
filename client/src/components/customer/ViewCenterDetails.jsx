import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FaStar, FaRegStar, FaThumbsUp, FaRegThumbsUp, FaThumbsDown, FaRegThumbsDown } from "react-icons/fa";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

// texts of this page (the same en / ar idea as customerLang)
const TX = {
  en: {
    chooseBranch: "Choose a branch",
    noTreatmentsBranch: "No treatments are available in this branch yet.",
    loadingReviews: "Loading reviews...",
    reviewsCount: "{n} reviews",
    reviewCustomer: "Customer",
    reviewTreatment: "Treatment",
    like: "Like",
    dislike: "Dislike",
    loginToReact: "Please login first to like or dislike a review.",
    reactFailed: "Could not save your reaction. Please try again.",
    justNow: "Just now",
  },
  ar: {
    chooseBranch: "اختر الفرع",
    noTreatmentsBranch: "لا توجد علاجات في هذا الفرع حالياً.",
    loadingReviews: "جارٍ تحميل التقييمات...",
    reviewsCount: "{n} تقييم",
    reviewCustomer: "عميل",
    reviewTreatment: "العلاج",
    like: "إعجاب",
    dislike: "عدم إعجاب",
    loginToReact: "الرجاء تسجيل الدخول أولاً للتفاعل مع التقييمات.",
    reactFailed: "تعذّر حفظ تفاعلك. حاول مرة أخرى.",
    justNow: "الآن",
  },
};

// compares branch names without caring about spaces or letter case
const normName = (value) => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
const cleanName = (value) => String(value || "").replace(/\s+/g, " ").trim();

// id of the logged in customer (the same "user" saved in localStorage at login)
const getUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user && user._id ? String(user._id) : "";
  } catch (error) {
    return "";
  }
};

// likes / dislikes are lists of user ids; anything else is treated as an empty list
const toIdList = (value) => (Array.isArray(value) ? value.map(String) : []);

const normalizeReview = (f) => ({
  ...f,
  likes: toIdList(f.likes),
  dislikes: toIdList(f.dislikes),
});

export default function CenterDetails() {
  const { centerId } = useParams();
  const { t, ts, lang } = useLang();
  const [searchParams] = useSearchParams();

  const [center, setCenter] = useState(null);
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Reviews of the currently selected branch only
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reactMsg, setReactMsg] = useState("");

  // The branch the customer came for (from the map or center card), if any
  const [selectedKey, setSelectedKey] = useState(normName(searchParams.get("branch")));

  const tx = (key, vars) => {
    let text = (TX[lang] || TX.en)[key] ?? TX.en[key] ?? key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        text = text.split(`{${k}}`).join(vars[k]);
      });
    }
    return text;
  };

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

  // Every branch of the center: branches saved in the profile + branches used by treatments
  const branches = useMemo(() => {
    const map = new Map();

    ((center && center.locations) || []).forEach((location) => {
      const key = normName(location.name);
      if (key && !map.has(key)) map.set(key, cleanName(location.name));
    });

    treatments.forEach((item) => {
      const key = normName(item.location);
      if (key && !map.has(key)) map.set(key, cleanName(item.location));
    });

    return [...map].map(([key, name]) => ({ key, name }));
  }, [center, treatments]);

  // If the wanted branch does not exist, use the first available branch
  const activeKey = branches.some((branch) => branch.key === selectedKey)
    ? selectedKey
    : branches.length > 0
      ? branches[0].key
      : "";

  const activeBranch = branches.find((branch) => branch.key === activeKey) || null;

  // Only the treatments of the chosen branch (a treatment without a branch stays visible everywhere)
  const visibleTreatments = useMemo(() => {
    if (branches.length <= 1) return treatments;

    return treatments.filter((item) => {
      const key = normName(item.location);
      return !key || key === activeKey;
    });
  }, [treatments, branches, activeKey]);

  // Load reviews for the selected branch only.
  // The backend uses the branch name to find its treatments and their bookings.
  useEffect(() => {
    if (!centerId || !activeBranch?.name) {
      setReviews([]);
      setReviewsLoading(false);
      return;
    }

    let cancelled = false;
    setReviewsLoading(true);
    setReactMsg("");

    const branchQuery = encodeURIComponent(activeBranch.name);

    fetch(`http://localhost:3002/feedback/center/${centerId}?branch=${branchQuery}`)
      .then(async (res) => {
        const data = await res.json();

        if (!res.ok || data.message !== "success") {
          throw new Error(data.message || "Failed to load reviews");
        }

        return data;
      })
      .then((data) => {
        if (cancelled) return;

        const list = (data.feedbacks || []).map(normalizeReview);
        list.sort(
          (a, b) =>
            new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );

        setReviews(list);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Error loading branch reviews:", error);
        setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [centerId, activeBranch?.name]);

  // Average rating of the selected branch only
  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;

    const sum = reviews.reduce((total, review) => {
      return total + (Number(review.rate) || 0);
    }, 0);

    return sum / reviews.length;
  }, [reviews]);

  const me = getUserId();

  const renderStars = (value, size = 16) =>
    [1, 2, 3, 4, 5].map((star) =>
      star <= Math.round(Number(value) || 0) ? (
        <FaStar
          key={star}
          size={size}
          color="#F4B942"
          className="cd-star cd-star-filled"
        />
      ) : (
        <FaRegStar
          key={star}
          size={size}
          color="#E2EAE4"
          className="cd-star cd-star-empty"
        />
      )
    );

  const formatDate = (value) => {
    const d = new Date(value);
    if (!value || isNaN(d.getTime())) return "";

    return d.toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Like / dislike: pressing the same button again removes the reaction
  const reactToReview = async (review, type) => {
    if (!me) {
      setReactMsg(tx("loginToReact"));
      return;
    }

    setReactMsg("");

    const current = review.likes.includes(me)
      ? "like"
      : review.dislikes.includes(me)
        ? "dislike"
        : "none";

    const next = current === type ? "none" : type;
    const previous = reviews;

    setReviews((list) =>
      list.map((item) =>
        item._id !== review._id
          ? item
          : {
            ...item,
            likes: item.likes
              .filter((id) => id !== me)
              .concat(next === "like" ? [me] : []),
            dislikes: item.dislikes
              .filter((id) => id !== me)
              .concat(next === "dislike" ? [me] : []),
          }
      )
    );

    try {
      const res = await fetch(
        `http://localhost:3002/feedback/${review._id}/react`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: me, reaction: next }),
        }
      );

      const data = await res.json();

      if (!res.ok || data.message !== "success") {
        throw new Error("react failed");
      }
    } catch (err) {
      setReviews(previous);
      setReactMsg(tx("reactFailed"));
    }
  };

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
        .customer-page.dark .cd-branch-btn {
          background: rgba(32, 36, 33, 0.95);
          color: #fff;
        }
        .customer-page.dark .cd-branch-btn.cd-active { background: #4f8577; }
        .cd-empty { text-align: center; }

        .cd-rating-summary {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
          margin: 0 auto 22px;
          text-align: center;
        }
        .cd-rating-summary strong { font-size: 22px; }
        .cd-rating-stars {
          display: inline-flex;
          gap: 5px;
          align-items: center;
        }

        /* حدود بيضاء ولمعان عند مرور الماوس على النجوم */
        .cd-star {
          cursor: pointer;
          transition: transform 0.22s ease, filter 0.22s ease;
          filter:
            drop-shadow(0 0 1px #ffffff)
            drop-shadow(0 0 2px rgba(255, 255, 255, 0.95))
            drop-shadow(0 2px 4px rgba(0, 0, 0, 0.25));
        }
        .cd-rating-stars:hover .cd-star,
        .cd-star:hover {
          transform: scale(1.16);
          filter:
            drop-shadow(0 0 2px #ffffff)
            drop-shadow(0 0 7px rgba(255, 255, 255, 1))
            drop-shadow(0 0 12px rgba(255, 225, 125, 0.95));
        }
        .cd-star:hover {
          transform: scale(1.28);
        }

        .cd-reviews-list {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 14px;
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
          text-align: start;
        }
        .cd-review-card {
          background: rgba(255, 255, 255, 0.92);
          color: #2f3d32;
          border: 1px solid #DCE8DF;
          border-inline-start: 5px solid #79A99D;
          border-radius: 12px;
          padding: 14px 16px;
          box-shadow: 0 3px 10px rgba(0, 0, 0, 0.06);
          min-width: 0;
        }
        .cd-review-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 8px;
        }
        .cd-review-name {
          font-weight: 700;
          font-size: 15px;
          overflow-wrap: anywhere;
        }
        .cd-review-treatment {
          font-size: 13px;
          color: #68766D;
          margin-top: 2px;
          overflow-wrap: anywhere;
        }
        .cd-review-date {
          font-size: 12px;
          color: #849187;
          white-space: nowrap;
        }
        .cd-review-comment {
          margin: 10px 0 12px;
          font-size: 14px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        .cd-react-row { display: flex; gap: 10px; }
        .cd-react-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid #C9D3CC;
          border-radius: 999px;
          background: #fff;
          color: #2f3d32;
          padding: 5px 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .cd-react-btn:hover { background: #eef6f0; }
        .cd-react-btn.cd-on {
          background: #4f8577;
          border-color: #4f8577;
          color: #fff;
        }
        .cd-react-btn.cd-on-dislike {
          background: #c0584b;
          border-color: #c0584b;
          color: #fff;
        }
        .cd-react-msg {
          text-align: center;
          color: #c0584b;
          font-size: 13px;
          margin: 0 0 10px;
        }
        .customer-page.dark .cd-review-card {
          background: rgba(32, 36, 33, 0.95);
          color: #fff;
          border-color: #3b4a40;
        }
        .customer-page.dark .cd-review-treatment,
        .customer-page.dark .cd-review-date {
          color: #b9c7bd;
        }
        .customer-page.dark .cd-react-btn {
          background: rgba(32, 36, 33, 0.95);
          color: #fff;
          border-color: #55655a;
        }
        .customer-page.dark .cd-react-btn.cd-on {
          background: #4f8577;
          border-color: #4f8577;
        }
        .customer-page.dark .cd-react-btn.cd-on-dislike {
          background: #c0584b;
          border-color: #c0584b;
        }
        .reviews-section {
          width: 100%;
          margin: 35px auto;
          text-align: center;
        }
        .reviews-section > h3 {
          text-align: center;
          font-size: 24px;
          font-weight: 700;
          margin-bottom: 20px;
        }
        .reviews-box {
          width: 100%;
          margin: 0 auto;
          padding: 0;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          border-radius: 0;
        }

        /* Center Details - Center all page content */
        .center-details-page {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 25px 20px;
          text-align: center;
        }

        /* خلفية فخمة ومتناسقة خلف الشعار واسم السنتر */
        .center-details-page .center-details-logo-box {
          width: 100%;
          max-width: 760px;
          height: auto;
          min-height: 240px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 10px;
          margin: 0 auto 28px;
          padding: 28px 24px 24px;
          border-radius: 22px;
          background:
            radial-gradient(circle at 50% 0%, rgba(122, 162, 125, 0.18), transparent 68%),
            linear-gradient(165deg, rgba(255, 255, 255, 0.96), rgba(237, 247, 239, 0.92));
          border: 1.5px solid rgba(79, 133, 119, 0.28);
          box-shadow:
            0 14px 32px rgba(47, 61, 50, 0.10),
            inset 0 1px 0 rgba(255, 255, 255, 0.9);
          overflow: visible;
        }

        .center-details-page .center-details-logo-box img {
          display: block;
          width: auto;
          max-width: 240px;
          height: auto;
          max-height: 140px;
          object-fit: contain;
          margin: 0 auto 14px;
          filter: drop-shadow(0 6px 14px rgba(47, 61, 50, 0.12));
        }

        .center-details-page .center-details-logo-box h2 {
          margin: 10px auto 4px;
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.2px;
          color: #243328;
          line-height: 1.35;
        }

        .center-details-page .center-details-logo-box p {
          margin: 4px auto 0;
          font-size: 14px;
          font-weight: 600;
          color: #4f7f55;
        }

        .customer-page.dark .center-details-page .center-details-logo-box {
          background:
            radial-gradient(circle at 50% 0%, rgba(155, 213, 166, 0.14), transparent 68%),
            linear-gradient(165deg, rgba(28, 38, 32, 0.96), rgba(20, 28, 23, 0.95));
          border-color: rgba(155, 213, 166, 0.24);
          box-shadow:
            0 14px 32px rgba(0, 0, 0, 0.35),
            inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }

        .customer-page.dark .center-details-page .center-details-logo-box h2 {
          color: #f4f8f5;
        }

        .customer-page.dark .center-details-page .center-details-logo-box p {
          color: #9bd5a6;
        }

        /* Branch selection */
        .cd-branches {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          align-items: center;
          width: 100%;
          margin: 0 auto 25px;
          text-align: center;
        }

        /* Treatments */
        .treatment-list {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          align-items: stretch;
          gap: 20px;
          width: 100%;
          margin: 0 auto;
        }

        .treatment-card {
          text-align: center;
          align-items: center;
        }

        .treatment-info {
          text-align: center;
        }

        /* Reviews */
        .reviews-section {
          width: 100%;
          margin: 40px auto;
          text-align: center;
        }

        .reviews-section > h3 {
          text-align: center;
          margin: 0 auto 22px;
        }

        .cd-rating-summary {
          justify-content: center;
          text-align: center;
          margin: 0 auto 25px;
        }

        .reviews-box {
          width: 100%;
          margin: 0 auto;
          padding: 0;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          border-radius: 0;
          text-align: center;
        }

        .cd-reviews-list {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          justify-content: center;
          justify-items: center;
          gap: 16px;
          width: 100%;
          max-width: 1050px;
          margin: 0 auto;
        }

        .cd-review-card {
          width: 100%;
          text-align: center;
        }

        .cd-review-head {
          justify-content: center;
          flex-wrap: wrap;
          text-align: center;
        }

        .cd-review-head > div {
          text-align: center;
        }

        .cd-review-comment {
          text-align: center;
        }

        .cd-react-row {
          justify-content: center;
          align-items: center;
        }

        .cd-react-msg,
        .cd-empty {
          text-align: center;
        }

        /* Mobile */
        @media (max-width: 600px) {
          .center-details-page {
            padding: 18px 12px;
          }

          .center-details-page .center-details-logo-box {
            padding: 20px 14px;
            border-radius: 18px;
          }

          .center-details-page .center-details-logo-box img {
            max-height: 115px;
          }

          .center-details-page .center-details-logo-box h2 {
            font-size: 21px;
          }

          .treatment-list {
            justify-content: center;
          }

          .cd-reviews-list {
            grid-template-columns: 1fr;
          }
        }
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
              <div
                className="cd-branches"
                role="tablist"
                aria-label={tx("chooseBranch")}
              >
                <span className="cd-branches-label">{tx("chooseBranch")}</span>

                {branches.map((branch) => (
                  <button
                    key={branch.key}
                    type="button"
                    role="tab"
                    aria-selected={branch.key === activeKey}
                    className={`cd-branch-btn${branch.key === activeKey ? " cd-active" : ""}`}
                    onClick={() => setSelectedKey(branch.key)}
                  >
                    {branch.name}
                  </button>
                ))}
              </div>
            )}

            <div className="treatment-list">
              {visibleTreatments.length === 0 ? (
                <p className="cd-empty">
                  {branches.length > 1
                    ? tx("noTreatmentsBranch")
                    : t("noTreatments")}
                </p>
              ) : (
                visibleTreatments.map((item) => (
                  <div className="treatment-card" key={item._id}>
                    <img
                      src={item.image || "/logo.png"}
                      alt={item.name || item.trName}
                    />

                    <div className="treatment-info">
                      <p>{item.name || item.trName}</p>
                      <span>
                        {item.price} {t("omr")}
                      </span>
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

              {reviews.length > 0 && (
                <div className="cd-rating-summary">
                  <strong>{averageRating.toFixed(1)}</strong>
                  <span className="cd-rating-stars">
                    {renderStars(averageRating, 20)}
                  </span>
                  <span>({tx("reviewsCount", { n: reviews.length })})</span>
                </div>
              )}

              <div className="reviews-box">
                {reviewsLoading ? (
                  <p>{tx("loadingReviews")}</p>
                ) : reviews.length === 0 ? (
                  <p>{t("noReviews")}</p>
                ) : (
                  <>
                    {reactMsg && <p className="cd-react-msg">{reactMsg}</p>}

                    <div className="cd-reviews-list">
                      {reviews.map((review) => {
                        const liked = !!me && review.likes.includes(me);
                        const disliked = !!me && review.dislikes.includes(me);

                        return (
                          <div className="cd-review-card" key={review._id}>
                            <div className="cd-review-head">
                              <div>
                                <div className="cd-review-name">
                                  {review.customerName || tx("reviewCustomer")}
                                </div>

                                {review.treatmentName && (
                                  <div className="cd-review-treatment">
                                    {review.treatmentName}
                                  </div>
                                )}
                              </div>

                              <span className="cd-review-date">
                                {formatDate(review.createdAt)}
                              </span>
                            </div>

                            <div className="cd-rating-stars">
                              {renderStars(review.rate, 17)}
                            </div>

                            {review.comment && (
                              <p className="cd-review-comment">
                                {review.comment}
                              </p>
                            )}

                            <div className="cd-react-row">
                              <button
                                type="button"
                                className={`cd-react-btn${liked ? " cd-on" : ""}`}
                                title={tx("like")}
                                aria-label={tx("like")}
                                aria-pressed={liked}
                                onClick={() => reactToReview(review, "like")}
                              >
                                {liked ? <FaThumbsUp /> : <FaRegThumbsUp />}
                                <span>{review.likes.length}</span>
                              </button>

                              <button
                                type="button"
                                className={`cd-react-btn${disliked ? " cd-on-dislike" : ""}`}
                                title={tx("dislike")}
                                aria-label={tx("dislike")}
                                aria-pressed={disliked}
                                onClick={() => reactToReview(review, "dislike")}
                              >
                                {disliked ? <FaThumbsDown /> : <FaRegThumbsDown />}
                                <span>{review.dislikes.length}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </CustomerLayout>
  );
}
