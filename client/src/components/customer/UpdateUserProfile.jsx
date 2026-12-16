import React, { useEffect, useState } from "react";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";
 
export default function UpdateUserProfile() {
  const { t, ts } = useLang();
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
 
  const savedUser = JSON.parse(localStorage.getItem("user") || "null");
  const userId = savedUser?._id;
 
  useEffect(() => {
    if (!userId) {
      setMessage("loginFirst");
      return;
    }
 
    fetch(`http://localhost:3002/customer/profile/${userId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.message === "success") {
          setUsername(data.user.username || "");
          setPhone(data.user.phone || "");
        } else {
          setMessage(data.message);
        }
      })
      .catch(() => setMessage("loadProfileFailed"));
  }, [userId]);
 
  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage("");
 
    if (!/^[97][0-9]{7}$/.test(phone)) return setMessage("invalidPhone");
    if (newPassword !== confirmPassword) return setMessage("passwordsMismatch");
    if (currentPassword && !newPassword) return setMessage("enterNewPassword");
    if (!userId) return setMessage("loginFirst");
 
    try {
      setLoading(true);
 
      const res = await fetch(`http://localhost:3002/customer/profile/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, currentPassword, newPassword }),
      });
 
      const data = await res.json();
 
      if (data.message === "success") {
        setPhone(data.user.phone);
        localStorage.setItem("user", JSON.stringify({ ...savedUser, ...data.user }));
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setMessage("profileUpdated");
      } else {
        setMessage(data.message);
      }
    } catch {
      setMessage("updateProfileFailed");
    } finally {
      setLoading(false);
    }
  };
 
  const passwordFields = [
    ["currentPassword", currentPassword, setCurrentPassword],
    ["newPassword", newPassword, setNewPassword],
    ["confirmPassword", confirmPassword, setConfirmPassword],
  ];
 
  return (
<CustomerLayout>
<div className="customer-content">
<div className="customer-box">
<img src="/logo.png" alt="HCS" className="customer-logo" />
<h2>{t("updateUserProfile")}</h2>
 
          <form className="customer-form" onSubmit={handleUpdate}>
<input
              type="text"
              dir="auto"
              value={username}
              readOnly
              placeholder={t("username")}
              style={{ backgroundColor: "#e9ecef", cursor: "not-allowed" }}
            />
 
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("phoneNumber")}
              required
            />
 
            {passwordFields.map(([key, value, setValue]) => (
<input
                key={key}
                type="password"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={t(key)}
              />
            ))}
 
            <button type="submit" disabled={loading}>
              {t(loading ? "updating" : "update")}
</button>
 
            {message && <p>{ts(t(message))}</p>}
</form>
</div>
</div>
</CustomerLayout>
  );
}