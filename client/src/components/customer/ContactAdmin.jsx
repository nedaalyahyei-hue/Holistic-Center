import React, { useState, useEffect } from "react";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";
import { useNavigate } from "react-router-dom";
 
export default function ContactAdmin() {
  const navigate = useNavigate();
  const { t, ts } = useLang();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
 
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
 
    if (!user?._id) {
  navigate("/login", { replace: true });
  return;
}
 
    fetch("http://localhost:3002/messages")
      .then((res) => res.json())
      .then((data) => {
        if (data.message === "success") {
          const userMessages = data.messages.filter((msg) => msg.customerId === user._id);
          setMessages(userMessages);
 
          // Mark unread admin messages as read
          const hasUnread = userMessages.some((msg) => msg.sender === "admin" && !msg.isRead);
 
          if (hasUnread) {
            fetch(`http://localhost:3002/messages/read-admin/${user._id}`, { method: "PUT" })
              .then((res) => res.json())
              .then((result) => {
                if (result.message === "success") {
                  window.dispatchEvent(new Event("adminMessagesRead"));
                }
              })
              .catch((error) => console.error(error));
          }
        }
      })
      .catch((error) => console.error(error));
  }, [navigate]);
 
  const handleSend = async () => {
    if (!message.trim()) return;
 
    const user = JSON.parse(localStorage.getItem("user") || "null");
 
    if (!user?._id) {
  navigate("/login", { replace: true });
  return;
}
 
    try {
      const response = await fetch("http://localhost:3002/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: user._id,
          customerName: user.username,
          sender: "user",
          text: message,
        }),
      });
 
      const data = await response.json();
 
      if (response.ok && data.message === "success") {
        setMessage("");
        alert(t("messageSent"));
      } else {
        alert(data.message ? ts(data.message) : t("sendFailed"));
      }
    } catch (error) {
      alert(t("cannotConnect"));
    }
  };
 
  return (
<CustomerLayout>
<div className="contact-admin-page">
<h1>{t("contactAdmin")}</h1>
 
        <div className="contact-admin-chat">
<div className="contact-admin-header">{t("chatWithAdmin")}</div>
 
          <div className="contact-admin-messages">
            {messages.length === 0 ? (
<p className="contact-admin-welcome">{t("welcomeMessage")}</p>
            ) : (
              messages.map((msg) => (
<div
                  key={msg._id}
                  style={{
                    display: "flex",
                    justifyContent: msg.sender === "user" ? "flex-end" : "flex-start",
                    marginBottom: "12px",
                  }}
>
<div
                    dir="auto"
                    style={{
                      background: msg.sender === "user" ? "#76a37b" : "#f0f0f0",
                      color: msg.sender === "user" ? "white" : "black",
                      padding: "12px 18px",
                      borderRadius: "15px",
                      maxWidth: "70%",
                    }}
>
                    {msg.text}
</div>
</div>
              ))
            )}
</div>
 
          <div className="contact-admin-input-area">
<input
              type="text"
              className="contact-admin-input"
              placeholder={t("typeMessage")}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
<button type="button" className="contact-admin-send" onClick={handleSend}>
              {t("send")}
</button>
</div>
</div>
</div>
</CustomerLayout>
  );
}