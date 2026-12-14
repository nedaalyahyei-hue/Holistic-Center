import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";
 
export default function CustomerCenters() {
  const { t, ts } = useLang();
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
 
  useEffect(() => {
    fetch("http://localhost:3002/customer/centers")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load centers");
        return res.json();
      })
      .then((data) => {
        if (data.message === "success") {
          setCenters(data.centers);
        } else {
          setError(data.message);
        }
      })
      .catch(() => setError("loadCentersFailed"))
      .finally(() => setLoading(false));
  }, []);
 
  return (
<CustomerLayout>
<div className="centers-content">
<h1>{t("discoverCenters")}</h1>
 
        {loading && <p>{t("loadingCenters")}</p>}
        {error && <p>{error === "loadCentersFailed" ? t(error) : ts(error)}</p>}
 
        {!loading && !error && centers.length === 0 && <p>{t("noCenters")}</p>}
 
        <div className="centers-grid">
          {centers.map((center) => (
<div className="center-card-customer" key={center._id}>
<img src={center.image || "/logo.png"} alt={center.centerName} />
 
              <h3>{center.centerName}</h3>
<p>{center.location || t("noLocation")}</p>
 
              <Link to={`/customer/center-details/${center._id}`}>
<button type="button">{t("viewCenter")}</button>
</Link>
</div>
          ))}
</div>
</div>
</CustomerLayout>
  );
}