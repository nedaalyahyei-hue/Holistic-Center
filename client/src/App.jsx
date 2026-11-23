import { BrowserRouter, Routes, Route } from "react-router-dom";

// AUTH
import Home from "./components/auth/Home";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import ForgetPassword from "./components/auth/ForgetPassword";
import ResetPassword from "./components/auth/ResetPassword";
import ClearSession from "./components/auth/ClearSession";

// ADMIN
import AdminDashboard from "./components/admin/AdminDashboard";
import AdminManagement from "./components/admin/AdminManagement";
import RegisterCenter from "./components/admin/RegisterCenter";
import AdminMessages from "./components/admin/AdminMessages";
import TreatmentManagement from "./components/admin/TreatmentManagement";
import AdminProfile from "./components/admin/AdminProfile";

// CENTER
import CenterGuard from "./components/center/CenterGuard";
import CenterDashboard from "./components/center/CenterDashboard";
import CenterManagement from "./components/center/CenterManagement";
import CenterProfile from "./components/center/CenterProfile";
import AddTreatment from "./components/center/AddTreatment";
import EditTretment from "./components/center/EditTreatment";
import UpdateandCancelAppointment from "./components/center/UpdateandCancelAppointment";
import UpdateAppointment from "./components/center/UpdateAppointment";
import AppointmentRefundApproval from "./components/center/AppointmentRefundApprovel";
import Doctors from "./components/center/Doctors";
import CenterReport from "./components/center/CenterReport";



// CUSTOMER
import UpdateUserProfile from "./components/customer/UpdateUserProfile";
import ViewCenters from "./components/customer/ViewCenters";
import ViewCenterDetails from "./components/customer/ViewCenterDetails";
import AppointmentBook from "./components/customer/AppointmentBook";
import Payment from "./components/customer/Payment";
import AppointmentsHistory from "./components/customer/AppointmentsHistory";
import Review from "./components/customer/Review";
import UserDashboard from "./components/customer/UserDashboard";
import Chatbot from "./components/customer/Chatbot";
import Contact from "./components/customer/Cnotact.jsx";
import BookingConfirmation from "./components/customer/BookingConfirmation";
import ContactAdmin from "./components/customer/ContactAdmin";
import CustomerGuard from "./components/customer/CustomerGuard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forget-password" element={<ForgetPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/management" element={<AdminManagement />} />
        <Route path="/admin/register-center" element={<RegisterCenter />} />
        <Route path="/admin/messages" element={<AdminMessages />} />
        <Route path="/admin/treatments" element={<TreatmentManagement />}/>
        <Route path="/admin/profile" element={<AdminProfile />} />
        
        <Route path="/center/dashboard" element={<CenterGuard><CenterDashboard /></CenterGuard>} />
        <Route path="/center/management" element={<CenterGuard><CenterManagement /></CenterGuard>} />
        <Route path="/center/center-profile" element={<CenterGuard><CenterProfile /></CenterGuard>} />
        <Route path="/center/add-treatment" element={<CenterGuard><AddTreatment /></CenterGuard>} />
        <Route path="/center/edit-treatment" element={<CenterGuard><EditTretment /></CenterGuard>} />
        <Route path="/center/management-appointment" element={<CenterGuard><UpdateandCancelAppointment /></CenterGuard>} />
        <Route path="/center/update-appointment" element={<CenterGuard><UpdateAppointment /></CenterGuard>} />
        <Route path="/center/appointment-refundApproval" element={<CenterGuard><AppointmentRefundApproval /></CenterGuard>} />
        <Route path="/center/doctors" element={<CenterGuard><Doctors /></CenterGuard>} />
        <Route path="/center/report" element={<CenterGuard><CenterReport /></CenterGuard>} />

        <Route path="/customer/update-profile" element={<CustomerGuard><UpdateUserProfile /></CustomerGuard>} />
        <Route path="/customer/centers" element={<ViewCenters />} />
        <Route path="/customer/center-details" element={<ViewCenterDetails />} />
        <Route path="/customer/center-details/:centerId" element={<ViewCenterDetails />} />
        <Route path="/customer/appointment-book/:treatmentId" element={<CustomerGuard><AppointmentBook /></CustomerGuard>} />
        <Route path="/customer/booking-confirmation" element={<CustomerGuard><BookingConfirmation /></CustomerGuard>} />
        <Route path="/customer/payment" element={<Payment />} />
        <Route path="/customer/history" element={<CustomerGuard><AppointmentsHistory /></CustomerGuard>} />
        <Route path="/customer/review" element={<CustomerGuard><Review /></CustomerGuard>} />
        <Route path="/customer/dashboard" element={<CustomerGuard><UserDashboard /></CustomerGuard>} />
        <Route path="/customer/chatbot" element={<Chatbot />} />
        <Route path="/customer/contact" element={<Contact />} />
        <Route path="/customer/contact-admin" element={<ContactAdmin />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;