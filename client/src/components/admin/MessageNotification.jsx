import React, { useEffect, useState } from "react";

// Component to show the number of unread messages
export default function MessageNotification() {

  // Store the number of unread messages
  const [unreadCount, setUnreadCount] = useState(0);

  // Get unread messages from the backend
  useEffect(() => {

    // Function to fetch unread messages
    const fetchUnreadMessages = async () => {
      try {

        // Send GET request to get all messages
        const response = await fetch("http://localhost:3002/messages");

        // Convert the response to JSON
        const data = await response.json();

        // Check if messages were loaded successfully
        if (data.message === "success") {

          // Count unread messages sent by customers
          const count = data.messages.filter(
            (msg) => msg.sender === "user" && msg.isRead === false
          ).length;

          // Update the unread messages count
          setUnreadCount(count);
        }

      } catch (error) {

        // Show an error if messages cannot be loaded
        console.error("Error fetching unread messages:", error);
      }
    };

    // Get unread messages when the page loads
    fetchUnreadMessages();

    // Check for new unread messages every 5 seconds
    const interval = setInterval(fetchUnreadMessages, 5000);

    // Stop checking when the component is removed
    return () => clearInterval(interval);
  }, []);

  // Hide the notification if there are no unread messages
  if (unreadCount === 0) return null;

  // Display the unread messages notification
  return (
    <span
      style={{

        // Set notification background color to red
        background: "#e74c3c",

        // Set text color to white
        color: "white",

        // Make the notification circular
        borderRadius: "50%",

        // Set notification size
        minWidth: "24px",
        height: "24px",

        // Center the number inside the notification
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",

        // Set number text style
        fontSize: "12px",
        fontWeight: "bold",

        // Add space before the notification (works in both directions)
        marginInlineStart: "10px",
      }}
    >

      {/* Display the number of unread messages */}
      {unreadCount}
    </span>
  );
}