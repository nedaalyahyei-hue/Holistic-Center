import React, { useState, useRef, useEffect } from "react";
import CustomerLayout from "./CustomerLayout";
import { TbMessageChatbotFilled } from "react-icons/tb";
import { IoSend } from "react-icons/io5";
import "./Customer.css";

const SERVER_URL = "http://localhost:3002";

const GREETING = {
  role: "assistant",
  content: "Hello! مرحباً! I can answer your questions about HCS in Arabic or English. How can I help you?",
};

export default function Chatbot() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([GREETING]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const quickQuestions = [
    "HOW TO REFUND?",
    "CAN I CHANGE CENTER AFTER PAYMENT ?",
    "HOW DO I RECEIVE THE REFUND?",
    "HOW CAN I EDIT MY PROFILE INFORMATION?",
  ];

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
        body: JSON.stringify({ messages: updated, customerEmail: user.email }),
      });
      const data = await res.json();

      setChat((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message === "success" ? data.reply : data.message || "Something went wrong.",
        },
      ]);
    } catch {
      setChat((prev) => [...prev, { role: "assistant", content: "Network error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="chatbot-content">
        <TbMessageChatbotFilled className="chatbot-main-icon" />

        <h1>AI Chatbot</h1>
        <p>How can I help you?</p>

        <div className="chat-window">
          {chat.map((m, i) => (
            <div
              key={i}
              dir="auto"
              className={`chat-bubble ${m.role === "user" ? "user" : "bot"}`}
            >
              {m.content}
            </div>
          ))}

          {loading && <div className="chat-bubble bot typing">...</div>}
          <div ref={bottomRef} />
        </div>

        <div className="chatbot-input-box">
          <input
            type="text"
            dir="auto"
            placeholder="HOW CAN I HELP YOU?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask(message)}
          />
          <button type="button" onClick={() => ask(message)} disabled={loading}>
            <IoSend />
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