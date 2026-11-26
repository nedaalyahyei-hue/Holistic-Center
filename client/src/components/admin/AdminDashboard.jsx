
import React, { useState, useEffect } from "react";
import "./Admin.css";

// Import icons used in the Admin Dashboard
import { MdLanguage } from "react-icons/md";
import { FaUsers, FaPlus, FaMoon, FaSun, FaBars, FaHome, FaRegUserCircle } from "react-icons/fa";
import { IoLogOutOutline } from "react-icons/io5";

// Used to move between pages
import { useNavigate } from "react-router-dom";

// Used to display charts
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, } from "recharts";

// Used to show message notifications
import MessageNotification from "./MessageNotification";

export default function AdminDashboard() {

  // Used to navigate between pages
  const navigate = useNavigate();

  // Control opening and closing the sidebar
  const [open, setOpen] = useState(true);

  // Control light mode and dark mode
  const [darkMode, setDarkMode] = useState(false);

  // Store the selected dashboard card
  const [activeCard, setActiveCard] = useState("");

  // Store the sorting order of centers
  const [sortOrder, setSortOrder] = useState("newest");

  // Store the center search text
  const [searchTerm, setSearchTerm] = useState("");

  // Store registered centers
  const [centers, setCenters] = useState([]);

  // Store the total number of customers
  const [totalCustomers, setTotalCustomers] = useState(0);

  // Store customer information
  const [usersData, setUsersData] = useState([]);

  // Store monthly registered users
  const [monthlyUsers, setMonthlyUsers] = useState([]);

  // Store the selected month for users
  const [userMonth, setUserMonth] = useState(
    new Date().getMonth() + 1
  );

  // Store the selected year for users
  const [userYear, setUserYear] = useState(
    new Date().getFullYear()
  );

  // Store monthly registered centers
  const [monthlyCenters, setMonthlyCenters] = useState([]);

  // Store monthly booking information
  const [monthlyBookings, setMonthlyBookings] = useState([]);

  // Store the selected booking month
  const [bookingMonth, setBookingMonth] = useState(
    new Date().getMonth() + 1
  );

  // Store the selected booking year
  const [bookingYear, setBookingYear] = useState(
    new Date().getFullYear()
  );

  // Get all registered centers from the backend
  useEffect(() => {
    const fetchCenters = async () => {
      try {
        // Send request to the centers API
        const res = await fetch("http://localhost:3002/admin/centers");

        // Check if the request failed
        if (!res.ok) {
          throw new Error("Failed to fetch centers");
        }

        // Convert the response to JSON
        const data = await res.json();

        // Store center information
        setCenters(
          data.map((center) => ({
            id: center._id,
            name: center.centerName,
            img: center.image,
            location: center.location,
            date: center.createdAt || "",
            email: center.email || "",
            phone: center.phone || "",
          }))
        );

      } catch (error) {
        // Show an error if centers cannot be loaded
        console.error("Error fetching centers:", error);
      }
    };

    // Run the function when the page loads
    fetchCenters();
  }, []);

  // Get the total number of registered customers
  useEffect(() => {
    const fetchCustomersCount = async () => {
      try {
        // Send request to the customers count API
        const res = await fetch("http://localhost:3002/admin/customers/count");

        // Check if the request failed
        if (!res.ok) {
          throw new Error("Failed to fetch customers count");
        }

        // Convert the response to JSON
        const data = await res.json();

        // Display data in the console
        console.log("Centers from MongoDB:", data);

        // Store the total number of customers
        setTotalCustomers(data.totalCustomers);

      } catch (error) {
        // Show an error if customer count cannot be loaded
        console.error("Error fetching customers count:", error);
      }
    };

    // Run when the page loads
    fetchCustomersCount();
  }, []);

  // Get registered customer information
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        // Send request to the customers API
        const res = await fetch("http://localhost:3002/admin/customers");

        // Check if the request failed
        if (!res.ok) {
          throw new Error("Failed to fetch customers");
        }

        // Convert the response to JSON
        const data = await res.json();

        // Store customer ID, name, and email
        setUsersData(
          data.map((user) => ({
            id: user._id,
            name: user.username,
            email: user.email,
          }))
        );

      } catch (error) {
        // Show an error if customers cannot be loaded
        console.error("Error fetching customers:", error);
      }
    };

    // Run when the page loads
    fetchCustomers();
  }, []);

  // Get monthly registered centers
  useEffect(() => {
    fetch("http://localhost:3002/admin/centers/monthly")
      .then((res) => res.json())
      .then((data) => setMonthlyCenters(data))
      .catch((error) => console.error(error));
  }, []);

  // Get monthly registered users
  useEffect(() => {
    const fetchMonthlyUsers = async () => {
      try {
        // Send request to the monthly customers API
        const res = await fetch("http://localhost:3002/admin/customers/monthly");

        // Check if the request failed
        if (!res.ok) {
          throw new Error("Failed to fetch monthly users");
        }

        // Convert the response to JSON
        const data = await res.json();

        // Store the month and total users
        setMonthlyUsers(
          data.map((item) => ({
            month: item._id,
            total: item.total,
          }))
        );

      } catch (error) {
        // Show an error if monthly users cannot be loaded
        console.error("Error fetching monthly users:", error);
      }
    };

    // Run when the page loads
    fetchMonthlyUsers();
  }, []);

  // Get monthly bookings based on selected month and year
  useEffect(() => {
    const fetchMonthlyBookings = async () => {
      try {
        // Send request to the monthly bookings API
        const response = await fetch(
          `http://localhost:3002/admin/bookings/monthly?month=${bookingMonth}&year=${bookingYear}`
        );

        // Check if the request failed
        if (!response.ok) {
          throw new Error("Failed to fetch monthly bookings");
        }

        // Convert the response to JSON
        const data = await response.json();

        // Store monthly booking information
        setMonthlyBookings(data);

      } catch (error) {
        // Show an error if bookings cannot be loaded
        console.error("Error fetching monthly bookings:", error);
      }
    };

    // Run when the selected month or year changes
    fetchMonthlyBookings();
  }, [bookingMonth, bookingYear]);

  // Sample booking data
  const bookingsData = [
    { id: 1, userEmail: "ahmed.balushi@example.com", date: "15 May 2026", time: "10:00 AM", center: "Abna Freish Center" },
    { id: 2, userEmail: "sara.riyami@example.com", date: "16 May 2026", time: "11:30 AM", center: "Muscat Hijama Center" },
    { id: 3, userEmail: "mazin.harthy@example.com", date: "18 May 2026", time: "09:00 AM", center: "BMC Center" },
  ];

  // Sort centers by registration date
  const sortedCenters = [...centers].sort((a, b) => {

    // Convert registration dates to numbers
    const dateA = new Date(a.date).getTime() || 0;
    const dateB = new Date(b.date).getTime() || 0;

    // Sort from newest to oldest or oldest to newest
    return sortOrder === "newest"
      ? dateB - dateA
      : dateA - dateB;
  });
  // Filter centers by name, email, or phone number
  const filteredCenters = sortedCenters.filter((center) => {
    const search = searchTerm.trim().toLowerCase();

    return (
      (center.name || "").toLowerCase().includes(search) ||
      (center.email || "").toLowerCase().includes(search) ||
      String(center.phone || "").includes(search)
    );
  });

  // Display the Admin Dashboard page
  return (
    <div className={`admin-page ${darkMode ? "dark" : ""}`}>
      <div className="overlay">

        {/* Top navigation bar */}
        <div className="topbar">

          {/* Left side of the top bar */}
          <div className="topbar-left">

            {/* Open or close the sidebar */}
            <button className="icon-btn" onClick={() => setOpen(!open)}>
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

            {/* Go to the top of the Dashboard */}
            <span
              className="nav-item active"
              onClick={() => {
                setActiveCard("");
                document.querySelector(".content-wrapper")?.scrollTo({
                  top: 0,
                  behavior: "smooth",
                });
              }}
            >
              Dashboard
            </span>

            {/* Go to Admin Management */}
            <span className="nav-item" onClick={() => navigate("/admin/management")}>
              Admin Management
            </span>
          </div>

          {/* Right side of the top bar */}
          <div className="topbar-right">

            {/* Go to Dashboard */}
            <button className="icon-btn" onClick={() => navigate("/admin/dashboard")}>
              <FaHome />
            </button>

            {/* Change between dark mode and light mode */}
            <button className="icon-btn" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <FaSun color="#f1c40f" /> : <FaMoon />}
            </button>

            {/* Language icon */}
            <button className="icon-btn">
              <MdLanguage />
            </button>
          </div>
        </div>

        {/* Main page layout */}
        <div className="layout">

          {/* Sidebar navigation menu */}
          <div className={`sidebar ${open ? "open" : ""}`}>

            <div className="sidebar-content">

              {/* Dashboard menu */}
              <div
                className="sidebar-item active"
                onClick={() => {
                  setActiveCard("");
                  document.querySelector(".content-wrapper")?.scrollTo({
                    top: 0,
                    behavior: "smooth",
                  });
                }}
              >
                Dashboard
              </div>

              {/* Admin Management menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/management")}
              >
                Admin Management
              </div>

              {/* Register Center menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/register-center")}
              >
                Register Center
              </div>

              {/* Category Management menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/treatments")}
              >
                Category Management
              </div>

              {/* Messages menu */}
              <div
                className="sidebar-item"
                onClick={() => navigate("/admin/messages")}
              >
                Messages

                {/* Show message notifications */}
                <MessageNotification />
              </div>
            </div>

            {/* Logout and return to home page */}
            <div
              className="sidebar-logout"
              onClick={() => navigate("/")}
            >
              <IoLogOutOutline style={{ marginRight: '8px' }} />
              Logout
            </div>
          </div>

          {/* Main Dashboard content */}
          <div className="content-wrapper">

            {/* Page title */}
            <h2 className="title">Admin Dashboard</h2>

            {/* Dashboard statistics cards */}
            <div className="cards-container">

              {/* Total registered centers card */}
              <div
                className={`card clickable-card ${activeCard === "centers" ? "active-card" : ""}`}
                onClick={() => setActiveCard(activeCard === "centers" ? "" : "centers")}
              >
                <FaHome className="card-icon" />
                <p>Total Registered Centers</p>

                {/* Display total number of centers */}
                <h3>{centers.length}</h3>
              </div>

              {/* Total registered users card */}
              <div
                className={`card clickable-card ${activeCard === "users" ? "active-card" : ""}`}
                onClick={() => setActiveCard(activeCard === "users" ? "" : "users")}
              >
                <FaUsers className="card-icon" />
                <p>Total Registered Users</p>

                {/* Display total number of customers */}
                <h3>{totalCustomers}</h3>
              </div>

              {/* Total bookings card */}
              <div
                className={`card clickable-card ${activeCard === "bookings" ? "active-card" : ""}`}
                onClick={() => setActiveCard(activeCard === "bookings" ? "" : "bookings")}
              >
                <FaPlus className="card-icon" />
                <p>Total Booking Per Center</p>

                {/* Calculate total bookings for selected month and year */}
                <h3>
                  {monthlyBookings.reduce((sum, center) => sum + center.total, 0)}
                </h3>
              </div>
            </div>

            {/* Show centers when the centers card is selected */}
            {activeCard === "centers" && (
              <div className="dashboard-record-box">

                {/* Centers summary title and sorting */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '20px'
                  }}
                >
                  <h2>Centers Summary</h2>


                  <input
                    type="text"
                    className="input"
                    placeholder="Search centers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: "220px", padding: "5px 10px" }}
                  />
                  {/* Select sorting order */}
                  <select
                    className="input"
                    style={{ width: 'auto', padding: '5px 10px' }}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                  >
                    <option value="newest">Sort by Newest</option>
                    <option value="oldest">Sort by Oldest</option>
                  </select>
                </div>

                {/* Display registered centers */}
                <div className="records-grid">
                  {filteredCenters.length === 0 && (
                    <p style={{ textAlign: "center", fontWeight: "bold" }}>
                      No centers found
                    </p>
                  )}

                  {/* Display each center information */}
                  {filteredCenters.map((center) => (
                    <div
                      key={center.id}
                      className="dashboard-record-card"
                      style={{ cursor: "pointer" }}

                      // Open center details when clicked
                      onClick={() =>
                        navigate("/customer/center-details", {
                          state: { center },
                        })
                      }
                    >
                      <p><strong>Center Name:</strong> {center.name}</p>
                      <p><strong>Email:</strong> {center.email}</p>
                      <p><strong>Phone:</strong> {center.phone}</p>
                      <p><strong>Registration Date:</strong> {center.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Show users chart when users card is selected */}
            {activeCard === "users" && (
              <div
                className="dashboard-record-box"
                style={{
                  background: "#ffffff",
                  padding: "30px",
                  borderRadius: "18px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
                }}
              >

                {/* Users chart title */}
                <h2
                  style={{
                    color: "#34483D",
                    fontSize: "22px",
                    marginBottom: "25px",
                    textAlign: "center",
                  }}
                >
                  Monthly Registered Users
                </h2>

                {/* Month and year filters */}
                <div
                  style={{
                    display: "flex",
                    gap: "15px",
                    justifyContent: "center",
                    margin: "20px 0",
                  }}
                >

                  {/* Select month */}
                  <select
                    value={userMonth}
                    onChange={(e) => setUserMonth(Number(e.target.value))}
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {new Date(2026, i, 1).toLocaleString("en-US", {
                          month: "long",
                        })}
                      </option>
                    ))}
                  </select>

                  {/* Select year */}
                  <select
                    value={userYear}
                    onChange={(e) => setUserYear(Number(e.target.value))}
                  >
                    {[2025, 2026, 2027, 2028].map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Users bar chart */}
                <div style={{ width: "100%", height: 350 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart

                      // Filter users by selected month and year
                      data={monthlyUsers.filter((item) => {
                        const [year, month] = item.month.split("-").map(Number);

                        return year === userYear && month === userMonth;
                      })}
                    >
                      {/* Chart grid */}
                      <CartesianGrid strokeDasharray="3 3" />

                      {/* Show month on X axis */}
                      <XAxis dataKey="month" />

                      {/* Show total users on Y axis */}
                      <YAxis allowDecimals={false} />

                      {/* Show details when hovering */}
                      <Tooltip />

                      {/* Display registered users as bars */}
                      <Bar
                        dataKey="total"
                        name="Registered Users"
                        fill="#76a37b"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Show bookings chart when bookings card is selected */}
            {activeCard === "bookings" && (
              <div
                className="dashboard-record-box"
                style={{
                  background: "#ffffff",
                  padding: "30px",
                  borderRadius: "18px",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
                }}
              >

                {/* Bookings chart title */}
                <h2 style={{ textAlign: "center", color: "#34483D" }}>
                  Total Booking Per Center
                </h2>

                {/* Month and year filters */}
                <div
                  style={{
                    display: "flex",
                    gap: "15px",
                    justifyContent: "center",
                    margin: "20px 0"
                  }}
                >

                  {/* Select booking month */}
                  <select
                    value={bookingMonth}
                    onChange={(e) => setBookingMonth(Number(e.target.value))}
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {new Date(2026, i, 1).toLocaleString("en-US", {
                          month: "long"
                        })}
                      </option>
                    ))}
                  </select>

                  {/* Select booking year */}
                  <select
                    value={bookingYear}
                    onChange={(e) => setBookingYear(Number(e.target.value))}
                  >
                    {[2025, 2026, 2027, 2028].map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Bookings bar chart */}
                <div style={{ width: "100%", height: 400 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={monthlyBookings}
                      margin={{ top: 20, right: 20, left: 25, bottom: 50 }}
                    >

                      {/* Chart grid */}
                      <CartesianGrid strokeDasharray="3 3" />

                      {/* Display center names on X axis */}
                      <XAxis
                        dataKey="centerName"
                        angle={-35}
                        textAnchor="end"
                        interval={0}
                        height={110}
                        tick={{ fontSize: 11 }}
                      />

                      {/* Display total bookings on Y axis */}
                      <YAxis allowDecimals={false} />

                      {/* Show booking details when hovering */}
                      <Tooltip />

                      {/* Display total bookings for each center */}
                      <Bar
                        dataKey="total"
                        name="Total Bookings"
                        fill="#79A99D"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
