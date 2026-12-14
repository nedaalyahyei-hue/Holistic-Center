import { useSyncExternalStore } from "react";

const KEY = "adminLang";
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
    language: "Language",
    adminProfile: "Admin Profile",
    dashboard: "Dashboard",
    adminManagement: "Admin Management",

    m1: "January", m2: "February", m3: "March", m4: "April", m5: "May", m6: "June",
    m7: "July", m8: "August", m9: "September", m10: "October", m11: "November", m12: "December",

    // Dashboard
    adminDashboard: "Admin Dashboard",
    totalCenters: "Total Registered Centers",
    totalUsers: "Total Registered Users",
    totalBookingPerCenter: "Total Booking Per Center",
    centersSummary: "Centers Summary",
    searchCenters: "Search centers...",
    sortNewest: "Sort by Newest",
    sortOldest: "Sort by Oldest",
    noCentersFound: "No centers found",
    centerNameC: "Center Name:",
    emailC: "Email:",
    phoneC: "Phone:",
    registrationDateC: "Registration Date:",
    monthlyUsers: "Monthly Registered Users",
    registeredUsers: "Registered Users",
    totalBookings: "Total Bookings",

    // Management
    centersManagement: "Centers Management",
    centerName: "Center Name",
    actions: "Actions",
    save: "Save",
    update: "Update",
    block: "Block",
    unblock: "Unblock",
    enterCenterName: "Please enter center name",
    updateFailed: "Update failed",
    nameUpdated: "Center name updated successfully!",
    cannotConnect: "Cannot connect to server",
    confirmBlock: "Are you sure you want to block {name}?",
    confirmUnblock: "Are you sure you want to unblock {name}?",
    statusFailed: "Failed to update center status",
    centerBlocked: "Center blocked successfully!",
    centerUnblocked: "Center unblocked successfully!",
    // Messages
    customer: "Customer",
    userMessages: "User Messages",
    chatWith: "Chat with {name}",
    typeReply: "Type your reply...",
    send: "Send",
    selectUser: "Select a user to start chatting",
    usersList: "Users List",
    sendFailed: "Failed to send message",

    // Profile
    currentPassword: "Current Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    updatePassword: "Update Password",
    updating: "Updating...",
    loginAsAdmin: "Please login as Admin",
    passwordsRequired: "All password fields are required",
    passwordsMismatch: "New passwords do not match",
    passwordTooShort: "New password must be at least 8 characters",
    passwordUpdateFailed: "Failed to update password",
    passwordUpdated: "Password updated successfully!",

    // Sidebar, register center, categories
    profile: "Profile",
    registerCenter: "Register Center",
    categoryManagement: "Category Management",
    messages: "Messages",
    logout: "Logout",
    logoutTitle: "Log out?",
    logoutText: "Are you sure you want to log out of your account?",
    cancel: "Cancel",
    logoutYes: "Yes, log out",
    registerNewCenter: "Register New Center",
    enterNewCenterName: "Enter Center Name",
    crNumber: "CR Number",
    phoneNumber: "Phone Number",
    password: "Password",
    confirmCenterPassword: "Confirm Password",
    registrationFailed: "Registration failed",
    confirmationSent: "A confirmation email has been sent. Please check your email and confirm your account.",
    enterTreatmentName: "Enter treatment name",
    treatmentNameRequired: "Please enter treatment name",
    addTreatmentFailed: "Failed to add treatment",
    loadTreatmentsFailed: "Failed to load treatments",
    updateTreatmentFailed: "Failed to update treatment",
    saveChanges: "Save Changes",
    addTreatment: "Add Treatment",
    categoryList: "Treatment Category List",
    noTreatments: "No treatments added yet.",
    edit: "Edit",
  },

  ar: {
    language: "اللغة",
    adminProfile: "الملف الشخصي للأدمن",
    dashboard: "لوحة التحكم",
    adminManagement: "إدارة الأدمن",

    m1: "يناير", m2: "فبراير", m3: "مارس", m4: "أبريل", m5: "مايو", m6: "يونيو",
    m7: "يوليو", m8: "أغسطس", m9: "سبتمبر", m10: "أكتوبر", m11: "نوفمبر", m12: "ديسمبر",

    // Dashboard
    adminDashboard: "لوحة تحكم الأدمن",
    totalCenters: "إجمالي المراكز المسجلة",
    totalUsers: "إجمالي المستخدمين المسجلين",
    totalBookingPerCenter: "إجمالي الحجوزات لكل مركز",
    centersSummary: "ملخص المراكز",
    searchCenters: "ابحث عن مركز...",
    sortNewest: "الأحدث أولاً",
    sortOldest: "الأقدم أولاً",
    noCentersFound: "لا توجد مراكز",
    centerNameC: "اسم المركز:",
    emailC: "البريد الإلكتروني:",
    phoneC: "رقم الهاتف:",
    registrationDateC: "تاريخ التسجيل:",
    monthlyUsers: "المستخدمون المسجلون شهرياً",
    registeredUsers: "المستخدمون المسجلون",
    totalBookings: "إجمالي الحجوزات",

    // Management
    centersManagement: "إدارة المراكز",
    centerName: "اسم المركز",
    actions: "الإجراءات",
    save: "حفظ",
    update: "تعديل",
    block: "حظر",
    unblock: "إلغاء الحظر",
    enterCenterName: "الرجاء إدخال اسم المركز",
    updateFailed: "فشل التعديل",
    nameUpdated: "تم تعديل اسم المركز بنجاح!",
    cannotConnect: "تعذّر الاتصال بالخادم",
    confirmBlock: "هل أنت متأكد من حظر {name}؟",
    confirmUnblock: "هل أنت متأكد من إلغاء حظر {name}؟",
    statusFailed: "تعذّر تغيير حالة المركز",
    centerBlocked: "تم حظر المركز بنجاح!",
    centerUnblocked: "تم إلغاء حظر المركز بنجاح!",

    // Messages
    customer: "عميل",
    userMessages: "رسائل المستخدمين",
    chatWith: "المحادثة مع {name}",
    typeReply: "اكتب ردك...",
    send: "إرسال",
    selectUser: "اختر مستخدماً لبدء المحادثة",
    usersList: "قائمة المستخدمين",
    sendFailed: "تعذّر إرسال الرسالة",

    // Profile
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور الجديدة",
    updatePassword: "تغيير كلمة المرور",
    updating: "جارٍ التحديث...",
    loginAsAdmin: "الرجاء تسجيل الدخول كأدمن",
    passwordsRequired: "جميع حقول كلمة المرور مطلوبة",
    passwordsMismatch: "كلمتا المرور الجديدتان غير متطابقتين",
    passwordTooShort: "يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل",
    passwordUpdateFailed: "تعذّر تغيير كلمة المرور",
    passwordUpdated: "تم تغيير كلمة المرور بنجاح!",

    // Sidebar, register center, categories
    profile: "الملف الشخصي",
    registerCenter: "تسجيل مركز",
    categoryManagement: "إدارة التصنيفات",
    messages: "الرسائل",
    logout: "تسجيل الخروج",
    logoutTitle: "تسجيل الخروج؟",
    logoutText: "هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟",
    cancel: "إلغاء",
    logoutYes: "نعم، سجّل خروجي",
    registerNewCenter: "تسجيل مركز جديد",
    enterNewCenterName: "أدخل اسم المركز",
    crNumber: "رقم السجل التجاري",
    phoneNumber: "رقم الهاتف",
    password: "كلمة المرور",
    confirmCenterPassword: "تأكيد كلمة المرور",
    registrationFailed: "فشل التسجيل",
    confirmationSent: "تم إرسال رسالة تأكيد. الرجاء مراجعة بريدك الإلكتروني وتأكيد الحساب.",
    enterTreatmentName: "أدخل اسم التصنيف",
    treatmentNameRequired: "الرجاء إدخال اسم التصنيف",
    addTreatmentFailed: "تعذّرت إضافة التصنيف",
    loadTreatmentsFailed: "تعذّر تحميل التصنيفات",
    updateTreatmentFailed: "تعذّر تعديل التصنيف",
    saveChanges: "حفظ التغييرات",
    addTreatment: "إضافة تصنيف",
    categoryList: "قائمة تصنيفات العلاج",
    noTreatments: "لم تتم إضافة تصنيفات بعد.",
    edit: "تعديل",

    // messages coming from the server (add them from the backend as "srv:<exact message>")
    "srv:Center not found": "المركز غير موجود",
  },
};

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getSnapshot);

  // t("key", { name: "x" }) replaces {name} inside the text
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