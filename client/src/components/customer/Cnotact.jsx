import React, { useState, useEffect } from "react";
import CustomerLayout from "./CustomerLayout";
import { FaPhoneAlt } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import "./Customer.css";
import { useLang } from "./customerLang";
 
export default function Contact() {
 
  const { t } = useLang();
 
  const [centers, setCenters] = useState([]);
 
  const [selectedCenterId, setSelectedCenterId] = useState("");
 
  const loadCenters = () => {
 
    fetch("http://localhost:3002/customer/centers")
 
      .then((response) => response.json())
 
      .then((data) => {
 
        if (data.message === "success") {
 
          setCenters(data.centers || []);
 
        }
 
      })
 
      .catch((error) => console.error("Error loading centers:", error));
 
  };
 
  useEffect(() => {
 
    loadCenters();
 
    // a center can change its phone number while this page is open
 
    window.addEventListener("focus", loadCenters);
 
    return () => window.removeEventListener("focus", loadCenters);
 
  }, []);
 
  const selectedCenter = centers.find((center) => center._id === selectedCenterId);
 
  return (
<CustomerLayout>
<div className="contact-content">
<h1>{t("contactCenter")}</h1>
<p className="contact-subtitle">{t("contactSubtitle")}</p>
 
        <div className="contact-card">
<div className="contact-select">
<label htmlFor="centerSelect">{t("selectCenter")}</label>
 
            <select
 
              id="centerSelect"
 
              value={selectedCenterId}
 
              onChange={(e) => {
 
                setSelectedCenterId(e.target.value);
 
                loadCenters();
 
              }}
>
<option value="">{t("chooseCenter")}</option>
 
              {centers.map((center) => (
<option key={center._id} value={center._id}>
 
                  {center.centerName}
</option>
 
              ))}
</select>
</div>
 
          <div className="contact-row">
<div className="contact-icon">
<FaPhoneAlt />
</div>
 
            {selectedCenter && (
 
              selectedCenter.phone ? (
<p>
 
                  {t("contactC")}{" "}
<a href={`tel:${selectedCenter.phone}`} dir="ltr">
 
                    {selectedCenter.phone}
</a>
</p>
 
              ) : (
<p>{t("contactC")} {t("notAvailable")}</p>
 
              )
 
            )}
</div>
 
          <div className="contact-line"></div>
 
          <div className="contact-row">
<div className="contact-icon">
<MdEmail />
</div>
 
            {selectedCenter && (
<p>
<a href={`mailto:${selectedCenter.email}`} dir="ltr">
 
                  {selectedCenter.email}
</a>
</p>
 
            )}
</div>
</div>
</div>
</CustomerLayout>
 
  );
 
}
 