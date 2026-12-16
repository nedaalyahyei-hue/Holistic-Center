import React, { useState, useRef, useEffect } from "react";
import CustomerLayout from "./CustomerLayout";
import { TbMessageChatbotFilled } from "react-icons/tb";
import { IoSend } from "react-icons/io5";
import "./Customer.css";
import { useLang } from "./customerLang";
 
const SERVER_URL = "http://localhost:3002";
 
export default function Chatbot() {
  const { t, ts, isAr } = useLang();
  const [message, setMessage] = useState("");
  // The greeting is translated at display time, so it follows the language
  const [chat, setChat] = useState([{ role: "assistant", content: "", isGreeting: true }]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
 
  const quickQuestions = ["q1", "q2", "q3", "q4"].map((key) => t(key));
  const textOf = (m) => (m.isGreeting ? t("greeting") : m.content);
 
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);
 
  const ask = async (text) => {
    const clean = text.trim();
    if (!clean || loading) return;
 
    const updated = [...chat, { role: "user", content: clean }];
    setChat(updated);
    setMessage("");
    setLoading(true);
 
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
 
      const res = await fetch(`${SERVER_URL}/chatbot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updated.map((m) => ({ role: m.role, content: textOf(m) })),
          customerEmail: user.email,
        }),
      });
      const data = await res.json();
 
      const reply =
        data.message === "success"
          ? data.reply
          : data.message
            ? ts(data.message)
            : t("somethingWrong");
 
      setChat((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setChat((prev) => [...prev, { role: "assistant", content: t("networkError") }]);
    } finally {
      setLoading(false);
    }
  };
 
  return (
<CustomerLayout>
<div className="chatbot-content">
<TbMessageChatbotFilled className="chatbot-main-icon" />
 
        <h1>{t("aiChatbot")}</h1>
<p>{t("howCanIHelp")}</p>
 
        <div className="chat-window">
          {chat.map((m, i) => (
<div key={i} dir="auto" className={`chat-bubble ${m.role === "user" ? "user" : "bot"}`}>
              {textOf(m)}
</div>
          ))}
 
          {loading && <div className="chat-bubble bot typing">...</div>}
<div ref={bottomRef} />
</div>
 
        <div className="chatbot-input-box">
<input
            type="text"
            dir="auto"
            placeholder={t("howCanIHelp")}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask(message)}
          />
<button type="button" onClick={() => ask(message)} disabled={loading}>
<IoSend style={{ transform: isAr ? "scaleX(-1)" : "none" }} />
</button>
</div>
 
        <div className="quick-questions">
          {quickQuestions.map((q, index) => (
<button key={index} type="button" onClick={() => ask(q)}>
              {q}
</button>
          ))}
</div>
</div>
</CustomerLayout>
  );
}