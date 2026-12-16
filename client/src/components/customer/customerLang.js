import { useSyncExternalStore } from "react";
 
const KEY = "customerLang";

const listeners = new Set();
 
const readLang = () => {

  try {

    return localStorage.getItem(KEY) === "ar" ? "ar" : "en";

  } catch (error) {

    return "en";

  }

};
 
let current = readLang();
 
const subscribe = (cb) => {

  listeners.add(cb);

  return () => listeners.delete(cb);

};

const getSnapshot = () => current;
 
export function toggleLang() {

  current = current === "en" ? "ar" : "en";

  try {

    localStorage.setItem(KEY, current);

  } catch (error) {

    /* ignore */

  }

  listeners.forEach((l) => l());

}
 
const dict = {

  en: {

    // Layout

    language: "Language",

    home: "Home",

    centers: "Centers",

    login: "Login",

    profile: "Profile",

    dashboard: "Dashboard",

    manageBooking: "Manage Booking",

    chatbot: "Chatbot",

    centersContact: "Centers Contact",

    adminMessages: "Messages With Admin",

    logout: "Logout",

    logoutTitle: "Log out?",

    logoutText: "Are you sure you want to log out of your account?",

    cancel: "Cancel",

    logoutYes: "Yes, log out",

    back: "Back",
 
    // Common

    omr: "OMR",

    am: "AM",

    pm: "PM",

    na: "N/A",

    notAvailable: "Not available",

    unknownCenter: "Unknown Center",

    priceC: "Price:",

    dateC: "Date:",

    timeC: "Time:",

    centerC: "Center:",

    locationC: "Location:",

    duration: "Duration",

    minutes: "{n} minutes",

    booked: "Booked",

    available: "Available",

    loginFirst: "Please login first",

    cannotConnect: "Cannot connect to server",

    m1: "January",

    m2: "February",

    m3: "March",

    m4: "April",

    m5: "May",

    m6: "June",

    m7: "July",

    m8: "August",

    m9: "September",

    m10: "October",

    m11: "November",

    m12: "December",

    d0: "SUN",

    d1: "MON",

    d2: "TUE",

    d3: "WED",

    d4: "THU",

    d5: "FRI",

    d6: "SAT",
 
    // Centers and center details

    discoverCenters: "Discover our Trusted Centers",

    loadingCenters: "Loading centers...",

    loadCentersFailed: "Failed to load centers",

    noCenters: "No centers available yet.",

    noLocation: "Location not available",

    viewCenter: "View Center",

    selectCenterFirst: "Please select a center first",

    loadingCenter: "Loading center details...",

    loadCenterFailed: "Failed to load center",

    noTreatments: "No treatments available for this center yet.",

    details: "Details",

    customerReviews: "Customers Reviews",

    noReviews: "No reviews available yet.",
 
    // Booking

    treatmentBooking: "Treatment Booking",

    noDescription: "No description available.",

    selectDate: "Select Date",

    selectTime: "Select Time",

    noSlots: "No available time slots for this date.",

    alreadyBooked: "Already booked",

    confirmBooking: "Confirm Booking",

    bookingSummary: "Booking Summary",

    confirmAppointment: "Confirm Your Appointment",

    reviewDetails: "Please review your session details before proceeding to payment",

    selectedTreatment: "Selected Treatment",

    wellnessSession: "Wellness Session",

    date: "Date",

    time: "Time",

    location: "Location",

    notSelected: "Not selected",

    totalAmount: "Total Amount",

    confirming: "Confirming...",

    confirmPay: "Confirm & Pay",

    loginToBook: "Please login first to book an appointment.",

    missingBooking: "Booking details are missing.",

    missingCenter: "Center details are missing.",

    checkFailed: "Unable to check center availability. Please try again.",

    centerBlocked: "This center is temporarily unavailable for bookings. Please try again later.",
 
    // Payment

    treatmentPayment: "Treatment Payment",

    paymentPolicy: "I agree to be on date for my appointment and refunds follow the center’s policy, and are processed manually at center.",

    holisticCenters: "Holistic Centers",

    total: "Total",

    payWithCard: "Pay With Card",

    cardInfo: "Card Information",

    cardNumber: "Card Number",

    fullName: "Full Name",

    nameOnCard: "Name on Card",

    pay: "Pay {amount} OMR",

    processing: "Processing...",

    processingPayment: "Processing Payment...",

    pleaseWait: "Please wait.",

    paymentSuccess: "Payment Successful!",

    bookingConfirmed: "Your booking has been confirmed.",

    agreePolicy: "Please agree to the payment policy.",

    invalidCard: "Please enter a valid 16-digit card number.",

    invalidExpiry: "Please enter expiry date in MM/YY format.",

    invalidCvv: "Please enter a valid CVV.",

    enterCardName: "Please enter the cardholder name.",

    bookingFailed: "Booking failed. Please try again.",

    paymentFailed: "Unable to complete payment. Please try again.",
 
    // Manage booking

    downloadReport: "Download Report",

    searchBookings: "Search by center or treatment...",

    loadingBookings: "Loading bookings...",

    noBookings: "No bookings found.",

    noMatching: "No matching bookings found.",

    orderSummary: "Order Summary",

    bookingStatus: "Booking Status:",

    refundStatus: "Refund Status:",

    status_pending: "Pending",

    status_approved: "Approved",

    status_rejected: "Rejected",

    status_cancelled: "Cancelled",

    status_confirmed: "Confirmed",

    editBooking: "Edit Booking",

    refundPending: "Cancel & Refund Request Pending",

    requestRefund: "Request Cancel & Refund",

    writeReview: "Write a Review",

    selectNewDate: "Select New Date:",

    selectNewTime: "Select New Time:",

    noTimeSlots: "No available time slots.",

    saving: "Saving...",

    saveChanges: "Save Changes",

    updateBookingFailed: "Failed to update booking.",

    reason: "Reason for Cancellation:",

    reasonPlaceholder: "Enter your reason...",

    submitting: "Submitting...",

    submitRequest: "Submit Request",

    refundSubmitted: "Cancel & Refund request submitted successfully.",

    refundFailed: "Unable to submit refund request.",

    selectRating: "Please select a star rating.",

    writeReviewFirst: "Please write a review.",

    shareExperience: "Share your experience...",

    sending: "Sending...",

    sendReview: "Send Review",

    thankReview: "Thank you for your review!",

    reviewFailed: "Unable to submit review.",
 
    // Manage booking additional labels
    reportSystemTitle: "Holistic Center System",
    sortBy: "Sort by:",
    newestBooked: "Newest booked",
    oldestBooked: "Oldest booked",
    nearestAppointment: "Nearest appointment",
    priceLowToHigh: "Price: low to high",
    priceHighToLow: "Price: high to low",
    noRefundRequest: "No Refund Request",
    reportTitle: "Booking History Report",
    customerName: "Customer Name:",
    reportDate: "Report Date:",
    totalBookings: "Total Bookings:",
    reportNumber: "No.",
    reportCenter: "Center",
    reportTreatment: "Treatment",
    reportDateColumn: "Date",
    reportTime: "Time",
    reportPrice: "Price (OMR)",
    reportBookingStatus: "Booking Status",
    reportRefundStatus: "Refund Status",
    reportFileName: "HCS-Booking-Report.pdf",
    requestCancelRefundTitle: "Request Cancel & Refund",
    bookedSlot: "(Booked)",
    unableUpdateBooking: "Unable to update booking.",
    cancelRefundSuccess: "Your cancel & refund request has been submitted successfully.",
    thankReviewNotice: "Thank you for your review!",
    appointmentFinished: "This appointment has ended. Editing and refund requests are no longer available.",

    // Review page

    shareTitle: "Share Your Treatment Experience",

    shareSubtitle: "Tell us about your experience with the treatment, your feedback helps others make better choices!",

    leaveComment: "Leave a comment:",

    send: "Send",
 
    // Profile

    updateUserProfile: "Update User Profile",

    username: "Username",

    phoneNumber: "Phone Number",

    currentPassword: "Current Password (optional)",

    newPassword: "New Password (optional)",

    confirmPassword: "Confirm New Password",

    updating: "Updating...",

    update: "Update",

    invalidPhone: "Phone number must be 8 digits and start with 9 or 7",

    passwordsMismatch: "New passwords do not match",

    enterNewPassword: "Please enter a new password",

    profileUpdated: "Profile updated successfully",

    loadProfileFailed: "Failed to load profile",

    updateProfileFailed: "Failed to update profile",
 
    // Dashboard

    userDashboard: "User Dashboard",

    manageSystem: "Manage Your Holistic Centers System",

    bookingAnalysis: "User Booking and Analysis",

    bookingsByCenter: "My Bookings by Center",

    loadingDashboard: "Loading dashboard...",

    noYearBookings: "No bookings found for this year.",

    bookings: "Bookings",
    selectYear: "Select Year",
 
    // Contact center

    contactCenter: "Contact With Center",

    contactSubtitle: "We are here to help you on your wellness journey.",

    selectCenter: "Select Center",

    chooseCenter: "Choose a center",

    contactC: "Contact:",
 
    // Contact admin

    contactAdmin: "Contact With Admin",

    chatWithAdmin: "Chat with Admin",

    welcomeMessage: "How can we help you? Send us a message.",

    typeMessage: "Type your message...",

    messageSent: "Message sent successfully!",

    sendFailed: "Failed to send message",
 
    // Chatbot

    aiChatbot: "AI Chatbot",

    howCanIHelp: "How can I help you?",

    greeting: "Hello! I can answer your questions about HCS in Arabic or English. How can I help you?",

    q1: "How to refund?",

    q2: "Can I change center after payment?",

    q3: "How do I receive the refund?",

    q4: "How can I edit my profile information?",

    somethingWrong: "Something went wrong.",

    networkError: "Network error. Please try again.",

  },
 
  ar: {

    // Layout

    language: "اللغة",

    home: "الرئيسية",

    centers: "المراكز",

    login: "تسجيل الدخول",

    profile: "الملف الشخصي",

    dashboard: "لوحة التحكم",

    manageBooking: "إدارة الحجوزات",

    chatbot: "المساعد الآلي",

    centersContact: "التواصل مع المراكز",

    adminMessages: "رسائل الأدمن",

    logout: "تسجيل الخروج",

    logoutTitle: "تسجيل الخروج؟",

    logoutText: "هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟",

    cancel: "إلغاء",

    logoutYes: "نعم، سجّل خروجي",

    back: "رجوع",
 
    // Common

    omr: "ر.ع",

    am: "ص",

    pm: "م",

    na: "غير متوفر",

    notAvailable: "غير متوفر",

    unknownCenter: "مركز غير معروف",

    priceC: "السعر:",

    dateC: "التاريخ:",

    timeC: "الوقت:",

    centerC: "المركز:",

    locationC: "الموقع:",

    duration: "المدة",

    minutes: "{n} دقيقة",

    booked: "محجوز",

    available: "متاح",

    loginFirst: "الرجاء تسجيل الدخول أولاً",

    cannotConnect: "تعذّر الاتصال بالخادم",

    m1: "يناير",

    m2: "فبراير",

    m3: "مارس",

    m4: "أبريل",

    m5: "مايو",

    m6: "يونيو",

    m7: "يوليو",

    m8: "أغسطس",

    m9: "سبتمبر",

    m10: "أكتوبر",

    m11: "نوفمبر",

    m12: "ديسمبر",

    d0: "الأحد",

    d1: "الاثنين",

    d2: "الثلاثاء",

    d3: "الأربعاء",

    d4: "الخميس",

    d5: "الجمعة",

    d6: "السبت",
 
    // Centers and center details

    discoverCenters: "اكتشف مراكزنا الموثوقة",

    loadingCenters: "جارٍ تحميل المراكز...",

    loadCentersFailed: "تعذّر تحميل المراكز",

    noCenters: "لا توجد مراكز متاحة حالياً.",

    noLocation: "الموقع غير متوفر",

    viewCenter: "عرض المركز",

    selectCenterFirst: "الرجاء اختيار مركز أولاً",

    loadingCenter: "جارٍ تحميل تفاصيل المركز...",

    loadCenterFailed: "تعذّر تحميل المركز",

    noTreatments: "لا توجد علاجات في هذا المركز حالياً.",

    details: "التفاصيل",

    customerReviews: "تقييمات العملاء",

    noReviews: "لا توجد تقييمات بعد.",
 
    // Booking

    treatmentBooking: "حجز العلاج",

    noDescription: "لا يوجد وصف.",

    selectDate: "اختر التاريخ",

    selectTime: "اختر الوقت",

    noSlots: "لا توجد مواعيد متاحة في هذا التاريخ.",

    alreadyBooked: "محجوز مسبقاً",

    confirmBooking: "تأكيد الحجز",

    bookingSummary: "ملخص الحجز",

    confirmAppointment: "أكّد موعدك",

    reviewDetails: "الرجاء مراجعة تفاصيل جلستك قبل الانتقال للدفع",

    selectedTreatment: "العلاج المختار",

    wellnessSession: "جلسة علاجية",

    date: "التاريخ",

    time: "الوقت",

    location: "الموقع",

    notSelected: "لم يتم الاختيار",

    totalAmount: "المبلغ الإجمالي",

    confirming: "جارٍ التأكيد...",

    confirmPay: "تأكيد ودفع",

    loginToBook: "الرجاء تسجيل الدخول أولاً لحجز موعد.",

    missingBooking: "بيانات الحجز ناقصة.",

    missingCenter: "بيانات المركز ناقصة.",

    checkFailed: "تعذّر التحقق من توفر المركز. حاول مرة أخرى.",

    centerBlocked: "هذا المركز غير متاح للحجز مؤقتاً. حاول لاحقاً.",
 
    // Payment

    treatmentPayment: "دفع العلاج",

    paymentPolicy: "أوافق على الالتزام بموعدي، وأن الاسترجاع يخضع لسياسة المركز ويتم يدوياً في المركز.",

    holisticCenters: "المراكز الشمولية",

    total: "المجموع",

    payWithCard: "الدفع بالبطاقة",

    cardInfo: "بيانات البطاقة",

    cardNumber: "رقم البطاقة",

    fullName: "الاسم الكامل",

    nameOnCard: "الاسم على البطاقة",

    pay: "ادفع {amount} ر.ع",

    processing: "جارٍ المعالجة...",

    processingPayment: "جارٍ معالجة الدفع...",

    pleaseWait: "الرجاء الانتظار.",

    paymentSuccess: "تم الدفع بنجاح!",

    bookingConfirmed: "تم تأكيد حجزك.",

    agreePolicy: "الرجاء الموافقة على سياسة الدفع.",

    invalidCard: "أدخل رقم بطاقة صحيح من 16 رقماً.",

    invalidExpiry: "أدخل تاريخ الانتهاء بصيغة MM/YY.",

    invalidCvv: "أدخل رمز CVV صحيح.",

    enterCardName: "أدخل اسم حامل البطاقة.",

    bookingFailed: "فشل الحجز. حاول مرة أخرى.",

    paymentFailed: "تعذّر إتمام الدفع. حاول مرة أخرى.",
 
    // Manage booking

    downloadReport: "تحميل التقرير",

    searchBookings: "ابحث بالمركز أو العلاج...",

    loadingBookings: "جارٍ تحميل الحجوزات...",

    noBookings: "لا توجد حجوزات.",

    noMatching: "لا توجد حجوزات مطابقة.",

    orderSummary: "ملخص الطلب",

    bookingStatus: "حالة الحجز:",

    refundStatus: "حالة الاسترجاع:",

    status_pending: "قيد الانتظار",

    status_approved: "مقبول",

    status_rejected: "مرفوض",

    status_cancelled: "ملغي",

    status_confirmed: "مؤكد",

    editBooking: "تعديل الحجز",

    refundPending: "طلب الإلغاء والاسترجاع قيد الانتظار",

    requestRefund: "طلب إلغاء واسترجاع",

    writeReview: "اكتب تقييماً",

    selectNewDate: "اختر التاريخ الجديد:",

    selectNewTime: "اختر الوقت الجديد:",

    noTimeSlots: "لا توجد مواعيد متاحة.",

    saving: "جارٍ الحفظ...",

    saveChanges: "حفظ التغييرات",

    updateBookingFailed: "تعذّر تعديل الحجز.",

    reason: "سبب الإلغاء:",

    reasonPlaceholder: "اكتب السبب...",

    submitting: "جارٍ الإرسال...",

    submitRequest: "إرسال الطلب",

    refundSubmitted: "تم إرسال طلب الإلغاء والاسترجاع بنجاح.",

    refundFailed: "تعذّر إرسال طلب الاسترجاع.",

    selectRating: "الرجاء اختيار عدد النجوم.",

    writeReviewFirst: "الرجاء كتابة التقييم.",

    shareExperience: "شاركنا تجربتك...",

    sending: "جارٍ الإرسال...",

    sendReview: "إرسال التقييم",

    thankReview: "شكراً على تقييمك!",

    reviewFailed: "تعذّر إرسال التقييم.",
    appointmentFinished: "انتهى وقت هذا الموعد. لم يعد تعديل الموعد أو طلب استرجاع المبلغ متاحاً.",

    // مفاتي إضافية لإدارة الحجوزات
    reportSystemTitle: "نظام المراكز الشمولية",
    sortBy: "الترتيب حسب:",
    newestBooked: "الأحدث حجزاً",
    oldestBooked: "الأقدم حجزاً",
    nearestAppointment: "أقرب موعد",
    priceLowToHigh: "السعر: من الأقل إلى الأعلى",
    priceHighToLow: "السعر: من الأعلى إلى الأقل",
    noRefundRequest: "لا يوجد طلب استرجاع",
    reportTitle: "تقرير سجل الحجوزات",
    customerName: "اسم العميل:",
    reportDate: "تاريخ التقرير:",
    totalBookings: "إجمالي الحجوزات:",
    reportNumber: "رقم",
    reportCenter: "المركز",
    reportTreatment: "العلاج",
    reportDateColumn: "التاريخ",
    reportTime: "الوقت",
    reportPrice: "السعر (ر.ع)",
    reportBookingStatus: "حالة الحجز",
    reportRefundStatus: "حالة الاسترجاع",
    reportFileName: "HCS-Booking-Report.pdf",
    requestCancelRefundTitle: "طلب إلغاء واسترجاع",
    bookedSlot: "(محجوز)",
    unableUpdateBooking: "تعذّر تعديل الحجز.",
    cancelRefundSuccess: "تم إرسال طلب الإلغاء والاسترجاع بنجاح.",
    thankReviewNotice: "شكراً على تقييمك!",

 
    // Review page

    shareTitle: "شاركنا تجربتك العلاجية",

    shareSubtitle: "أخبرنا عن تجربتك مع العلاج، فرأيك يساعد غيرك على الاختيار!",

    leaveComment: "اترك تعليقاً:",

    send: "إرسال",
 
    // Profile

    updateUserProfile: "تحديث الملف الشخصي",

    username: "اسم المستخدم",

    phoneNumber: "رقم الهاتف",

    currentPassword: "كلمة المرور الحالية (اختياري)",

    newPassword: "كلمة المرور الجديدة (اختياري)",

    confirmPassword: "تأكيد كلمة المرور الجديدة",

    updating: "جارٍ التحديث...",

    update: "تحديث",

    invalidPhone: "رقم الهاتف 8 أرقام ويبدأ بـ 9 أو 7",

    passwordsMismatch: "كلمتا المرور الجديدتان غير متطابقتين",

    enterNewPassword: "أدخل كلمة مرور جديدة",

    profileUpdated: "تم تحديث الملف بنجاح",

    loadProfileFailed: "تعذّر تحميل الملف",

    updateProfileFailed: "تعذّر تحديث الملف",
 
    // Dashboard

    userDashboard: "لوحة تحكم المستخدم",

    manageSystem: "إدارة حسابك في نظام المراكز الشمولية",

    bookingAnalysis: "الحجوزات والتحليلات",

    bookingsByCenter: "حجوزاتي حسب المركز",

    loadingDashboard: "جارٍ تحميل لوحة التحكم...",

    noYearBookings: "لا توجد حجوزات في هذه السنة.",

    bookings: "الحجوزات",
    selectYear: "اختر السنة",
 
    // Contact center

    contactCenter: "تواصل مع المركز",

    contactSubtitle: "نحن هنا لمساعدتك في رحلتك الصحية.",

    selectCenter: "اختر المركز",

    chooseCenter: "اختر مركزاً",

    contactC: "للتواصل:",
 
    // Contact admin

    contactAdmin: "تواصل مع الأدمن",

    chatWithAdmin: "المحادثة مع الأدمن",

    welcomeMessage: "كيف نقدر نساعدك؟ أرسل لنا رسالة.",

    typeMessage: "اكتب رسالتك...",

    messageSent: "تم إرسال الرسالة بنجاح!",

    sendFailed: "تعذّر إرسال الرسالة",
 
    // Chatbot

    aiChatbot: "المساعد الذكي",

    howCanIHelp: "كيف أقدر أساعدك؟",

    greeting: "مرحباً! أقدر أجاوب على أسئلتك عن HCS بالعربي أو الإنجليزي. كيف أقدر أساعدك؟",

    q1: "كيف أسترجع المبلغ؟",

    q2: "هل أقدر أغيّر المركز بعد الدفع؟",

    q3: "كيف أستلم المبلغ المسترجع؟",

    q4: "كيف أعدّل بيانات ملفي الشخصي؟",

    somethingWrong: "حدث خطأ ما.",

    networkError: "خطأ في الشبكة. حاول مرة أخرى.",
 
    // messages coming from the server: "srv:<exact message>": "..."

  },

};
 
export function useLang() {

  const lang = useSyncExternalStore(subscribe, getSnapshot);
 
  // t("key", { n: 5 }) replaces {n} inside the text

  const t = (key, vars) => {

    let text = dict[lang][key] ?? dict.en[key] ?? key;

    if (vars) {

      Object.keys(vars).forEach((k) => {

        text = text.split(`{${k}}`).join(vars[k]);

      });

    }

    return text;

  };
 
  // translates known server messages, leaves the others as they are

  const ts = (message) => dict[lang]["srv:" + message] ?? message;
 
  return { lang, t, ts, toggleLang, isAr: lang === "ar" };

}
 
