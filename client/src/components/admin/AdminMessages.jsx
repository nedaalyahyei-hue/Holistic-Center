
import React, { useState, useEffect } from "react";
import "./Admin.css";

// Import icons used in the Admin Messages page
import { FaMoon, FaSun, FaBars, FaHome, FaEnvelope, FaPaperPlane, FaRegUserCircle } from "react-icons/fa";
import { MdLanguage } from "react-icons/md";
import { IoLogOutOutline } from "react-icons/io5";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Used to show message notifications
import MessageNotification from "./MessageNotification";

export default function AdminMessages() {

  // Used to navigate between pages
  const navigate = useNavigate();

  // Control opening and closing the sidebar
  const [open, setOpen] = useState(true);

  // Control light mode and dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Store the selected customer ID
  const [selectedUserId, setSelectedUserId] = useState(null);

  // Store the Admin reply before sending
  const [replyText, setReplyText] = useState("");

  // Store customer conversations and messages
  const [chatData, setChatData] = useState({});

  // Get all messages from the backend when the page loads
  useEffect(() => {

    // Send GET request to the messages API
    fetch("http://localhost:3002/messages")
      .then((res) => res.json())
      .then((data) => {

        // Check if messages were loaded successfully
        if (data.message === "success") {
          const chats = {};

          // Go through each message
          data.messages.forEach((msg) => {
            const id = msg.customerId;

            // Create a conversation for each customer
            if (!chats[id]) {
              chats[id] = {
                name: msg.customerName || "Customer",
                messages: [],
              };
            }

            // Add the message to the customer's conversation
            chats[id].messages.push({
              sender: msg.sender,
              text: msg.text,
              isRead: msg.isRead ?? true,
              createdAt: msg.createdAt,
            });
          });

          // Store all conversations
          setChatData(chats);
        }
      })

      // Show an error if messages cannot be loaded
      .catch((error) => console.error(error));
  }, []);

  // Send a reply from Admin to the selected customer
  const handleSend = async () => {

    // Do not send an empty message or without a selected customer
    if (!replyText.trim() || !selectedUserId) return;

    try {

      // Send POST request to save the new message
      const response = await fetch("http://localhost:3002/messages", {
        method: "POST",

        // Tell the backend we are sending JSON data
        headers: {
          "Content-Type": "application/json",
        },

        // Send customer information and Admin reply
        body: JSON.stringify({
          customerId: selectedUserId,
          customerName: chatData[selectedUserId].name,
          sender: "admin",
          text: replyText.trim(),
        }),
      });

      // Convert the response to JSON
      const result = await response.json();

      // Check if sending the message failed
      if (!response.ok || result.message !== "success") {
        alert("Failed to send message");
        return;
      }

      // Add the new message to the displayed conversation
      setChatData((prev) => ({
        ...prev,
        [selectedUserId]: {
          ...prev[selectedUserId],
          messages: [
            ...prev[selectedUserId].messages,
            { sender: "admin", text: replyText.trim() },
          ],
        },
      }));

      // Clear the message input after sending
      setReplyText("");

    } catch (error) {

      // Show an error if the server cannot be reached
      console.error(error);
      alert("Cannot connect to server");
    }
  };

  // Get the conversation of the selected customer
  const selectedUser = chatData[selectedUserId];

  // Display the Admin Messages page
  return (
    <div className={`admin-page ${darkMode ? "dark" : ""}`}>
      <div className="overlay">

        {/* Top navigation bar */}
        <div className="topbar">

          {/* Left side of the top bar */}
          <div className="topbar-left">

            {/* Open or close the sidebar */}
            <button
              className="icon-btn"
              onClick={() => setOpen(!open)}
            >
              <FaBars />
            </button>

            {/* Go to Admin Profile */}
            <button
              className="icon-btn"
              onClick={() => navigate("/admin/profile")}
              title="Admin Profile"
              style={{ fontSize: "38px" }}
            >
              <FaRegUserCircle />
            </button>
          </div>

          {/* Center navigation links */}
          <div className="topbar-center">

            {/* Go to Dashboard */}
            <span
              className="nav-item"
              onClick={() => navigate("/admin/dashboard")}
            >
              Dashboard
            </span>

            {/* Go to Admin Management */}
            <span
              className="nav-item"
              onClick={() => navigate("/admin/management")}
            >
              Admin Management
            </span>
          </div>

          {/* Right side of the top bar */}
          <div className="topbar-right">

            {/* Go to Admin Messages */}
            <button className="icon-btn" onClick={() => navigate("/admin/messages")}><FaEnvelope color="#76a37b" /></button>

            {/* Go to Dashboard */}
            <button className="icon-btn" onClick={() => navigate("/admin/dashboard")}><FaHome /></button>

            {/* Change between dark mode and light mode */}
            <button className="icon-btn" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <FaSun color="#f1c40f" /> : <FaMoon />}
            </button>

            {/* Language icon */}
            <button className="icon-btn"><MdLanguage /></button>
          </div>
        </div>

        {/* Main page layout */}
        <div className="layout">

          {/* Sidebar navigation menu */}
          <div className={`sidebar ${open ? "open" : ""}`}>

            <div className="sidebar-content">

              {/* Dashboard menu */}
              <div className="sidebar-item" onClick={() => navigate("/admin/dashboard")}>Dashboard</div>

              {/* Admin Management menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/management")}
                style={{ cursor: "pointer" }}
              >
                Admin Management
              </div>

              {/* Register Center menu */}
              <div className="sidebar-item" onClick={() => navigate("/admin/register-center")}>Register Center</div>

              {/* Category Management menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/treatments")}
              >
                Category Management
              </div>

              {/* Messages menu with notifications */}
              <div
                className="sidebar-item active"
                onClick={() => navigate("/admin/messages")}
              >
                Messages
                <MessageNotification />
              </div>
            </div>

            {/* Logout and return to home page */}
            <div className="sidebar-logout" onClick={() => navigate("/")}>
              <IoLogOutOutline style={{ marginRight: '8px' }} /> Logout
            </div>
          </div>

          {/* Main Messages content */}
          <div className="content-wrapper">

            {/* Page title */}
            <h2 className="title">User Messages</h2>

            {/* Main chat area and users list */}
            <div className="dashboard-record-box" style={{ maxWidth: '1000px', display: 'flex', gap: '20px', height: '60vh' }}>

              {/* Chat conversation area */}
              <div className="dashboard-record-card" style={{ flex: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>

                {/* Show conversation if a customer is selected */}
                {selectedUserId ? (
                  <>

                    {/* Display messages of the selected customer */}
                    <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px' }}>

                      {/* Show selected customer name */}
                      <h3 style={{ borderBottom: '1px solid #eee', paddingBottom: '10px', marginBottom: '15px' }}>Chat with {selectedUser.name}</h3>

                      {/* Display all messages in the conversation */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

                        {/* Display each message */}
                        {selectedUser.messages.map((m, index) => (
                          <div
                            key={index}
                            style={{

                              // Admin messages appear on the right
                              // Customer messages appear on the left
                              alignSelf: m.sender === "admin" ? 'flex-end' : 'flex-start',

                              // Use different colors for Admin and customer
                              background: m.sender === "admin" ? '#76a37b' : '#f0f0f0',
                              color: m.sender === "admin" ? 'white' : 'black',
                              padding: '10px 15px',
                              borderRadius: '15px',
                              maxWidth: '70%',
                              fontSize: '14px'
                            }}
                          >

                            {/* Display message text */}
                            {m.text}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Message input and Send button */}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>

                      {/* Input field to type a reply */}
                      <input
                        type="text"
                        className="input"
                        placeholder="Type your reply..."
                        value={replyText}

                        // Update reply text when Admin types
                        onChange={(e) => setReplyText(e.target.value)}

                        // Send the message when Enter is pressed
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      />

                      {/* Send message button */}
                      <button className="remove-btn" style={{ background: '#76a37b', width: '60px' }} onClick={handleSend}>
                        <FaPaperPlane />
                      </button>
                    </div>
                  </>
                ) : (

                  // Show this message when no customer is selected
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#999' }}>
                    Select a user to start chatting
                  </div>
                )}
              </div>

              {/* Customers list area */}
              <div className="dashboard-record-card" style={{ flex: 1, overflowY: 'auto' }}>

                {/* Users list title */}
                <h3 style={{ marginBottom: '15px' }}>Users List</h3>

                {/* Display all customers with conversations */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

                  {/* Create one item for each customer */}
                  {Object.keys(chatData).map(id => (
                    <div
                      key={id}

                      // Open the selected customer conversation
                      onClick={async () => {

                        // Store the selected customer ID
                        setSelectedUserId(id);

                        try {

                          // Send PUT request to mark customer messages as read
                          const response = await fetch(
                            `http://localhost:3002/messages/read/${id}`,
                            { method: "PUT" }
                          );

                          // Stop if the request failed
                          if (!response.ok) return;

                          // Update message read status in the displayed list
                          setChatData((prev) => ({
                            ...prev,
                            [id]: {
                              ...prev[id],
                              messages: prev[id].messages.map((m) =>
                                m.sender === "user" ? { ...m, isRead: true } : m
                              ),
                            },
                          }));

                        } catch (error) {

                          // Show an error in the console
                          console.error(error);
                        }
                      }}

                      // Highlight the selected customer
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        background: selectedUserId === id ? '#76a37b' : '#f5f5f5',
                        color: selectedUserId === id ? 'white' : 'inherit',
                        transition: '0.3s'
                      }}
                    >

                      {/* Customer name and unread messages count */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>

                        {/* Display customer name */}
                        <strong>{chatData[id].name}</strong>

                        {/* Show notification if customer has unread messages */}
                        {chatData[id].messages.filter(
                          (m) => m.sender === "user" && m.isRead === false
                        ).length > 0 && (

                          // Red circle showing unread messages count
                          <span
                            style={{
                              background: "#e74c3c",
                              color: "white",
                              borderRadius: "50%",
                              minWidth: "22px",
                              height: "22px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                          >

                            {/* Count unread customer messages */}
                            {chatData[id].messages.filter(
                              (m) => m.sender === "user" && m.isRead === false
                            ).length}
                          </span>
                        )}
                      </div>

                      {/* Show the first 20 characters of the last message */}
                      <p style={{ fontSize: '12px', margin: '5px 0 0', opacity: 0.8 }}>
                        {chatData[id].messages[chatData[id].messages.length - 1].text.substring(0, 20)}...
                      </p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
