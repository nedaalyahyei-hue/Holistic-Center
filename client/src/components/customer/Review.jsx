import React, { useState } from "react";
import { FaRegStar, FaStar } from "react-icons/fa";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";
 
export default function Review() {
  const { t } = useLang();
  const [rating, setRating] = useState(0);
 
  return (
<CustomerLayout>
<div className="review-content">
<h1>{t("shareTitle")}</h1>
<p>{t("shareSubtitle")}</p>
<div className="review-form-area">
<div className="review-top-row">
<label>{t("leaveComment")}</label>
<div className="rating-stars">
              {[1, 2, 3, 4, 5].map((star) =>
                star <= rating ? (
<FaStar key={star} onClick={() => setRating(star)} className="star-icon active-star" />
                ) : (
<FaRegStar key={star} onClick={() => setRating(star)} className="star-icon" />
                )
              )}
</div>
</div>
<textarea className="review-textarea" dir="auto"></textarea>
<button className="review-send-btn">{t("send")}</button>
</div>
</div>
</CustomerLayout>
  );
}