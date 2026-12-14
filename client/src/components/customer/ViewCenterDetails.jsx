import React, { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import CustomerLayout from "./CustomerLayout";

import "./Customer.css";

import { useLang } from "./customerLang";
 
export default function CenterDetails() {

  const { centerId } = useParams();

  const { t, ts } = useLang();
 
  const [center, setCenter] = useState(null);

  const [treatments, setTreatments] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
 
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
 
  const errorText = ["selectCenterFirst", "loadCenterFailed"].includes(error)

    ? t(error)

    : ts(error);
 
  return (
<CustomerLayout>
<div className="center-details-page">

        {loading && <p>{t("loadingCenter")}</p>}
 
        {error && <p>{errorText}</p>}
 
        {!loading && !error && center && (
<>
<div className="center-details-logo-box">
<img src={center.image || "/logo.png"} alt={center.centerName} />
<h2>{center.centerName}</h2>
<p>{center.location || t("noLocation")}</p>
</div>
 
            <div className="treatment-list">

              {treatments.length === 0 ? (
<p>{t("noTreatments")}</p>

              ) : (

                treatments.map((item) => (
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
 
 