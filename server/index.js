import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import crypto from "crypto";
import dotenv from "dotenv";
import dns from "dns";

dotenv.config();

const app = express();
const SERVER_URL = "http://localhost:3002";

app.use(cors());
// images chosen from the device are saved as text, so the request body can be bigger
app.use(express.json({ limit: "2mb" }));

//added to make database work
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const conStr =
  "mongodb+srv://admin:admin123@hct-cluster.czj4w6k.mongodb.net/HCSDB?retryWrites=true&w=majority&appName=HCT-Cluster";

mongoose
  .connect(conStr)
  .then(() => {
    console.log("Database Connected...");
    migrateDoctors();
  })
  .catch((error) => console.log("Database Error: " + error));

// An image is either empty, a web link, or a small picture saved as text (data URL)
const MAX_IMAGE_CHARS = 700000;

function checkImage(image) {
  if (image === undefined || image === null || image === "") return null;
  if (typeof image !== "string") return "Invalid image";
  if (image.length > MAX_IMAGE_CHARS) return "Image is too large";
  if (/^https?:\/\//i.test(image)) return null;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) return null;
  return "Invalid image";
}

const UserSchema = new mongoose.Schema({
  username: String,
  centerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CENTER",
  },
  email: String,
  phone: String,
  password: String,

  role: {
    type: String,
    default: "customer",
  },

  isBlocked: {
    type: Boolean,
    default: false,
  },

  isEmailVerified: {
    type: Boolean,
    default: false,
  },

  emailVerificationToken: String,
  emailVerificationExpiry: Date,

  image: String,
  description: String,
  location: String,
  locations: [
    {
      name: { type: String, required: true },
      coordinates: { type: String, default: "" },
      mapUrl: { type: String, required: true },
    },
  ],

  resetCode: String,
  resetCodeExpiry: Date,
}, { timestamps: true });

const UserModel = mongoose.model("USER", UserSchema, "USER");
const CenterSchema = new mongoose.Schema(
  {
    centerName: String,
    email: String,
    phone: String,
    crNumber: { type: String, required: true },
    image: String,
    isActive: String,
    location: String,
  },
  { timestamps: true }
);

const CenterModel = mongoose.model("CENTER", CenterSchema, "CENTER");

// Register API
app.post("/register", async (req, res) => {
  try {
    const { username, email, phone, password } = req.body;

    const user = await UserModel.findOne({ email });

    if (user) {
      return res.send({ message: "User Exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const newUser = new UserModel({
      username,
      email,
      phone,
      password: hashedPassword,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpiry: verificationExpiry,
    });

    await newUser.save();
    const confirmUrl = `${SERVER_URL}/verify-email?token=${verificationToken}&action=yes`;
    const rejectUrl = `${SERVER_URL}/verify-email?token=${verificationToken}&action=no`;

    // Send Welcome Email
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "HCS - Confirm Your Registration",
        html: `
    <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
      <h2 style="color: #4F8577;">Welcome to Holistic Centers (HCS)!</h2>

      <p>Hello ${username},</p>
      <p>Your registration request has been received.</p>
      <p>Do you want to confirm your registration?</p>

      <a href="${confirmUrl}"
         style="display: inline-block; background: #4F8577; color: white;
                padding: 12px 28px; text-decoration: none;
                border-radius: 8px; margin: 10px;">
        Yes, Confirm
      </a>

      <a href="${rejectUrl}"
         style="display: inline-block; background: #C75B52; color: white;
                padding: 12px 28px; text-decoration: none;
                border-radius: 8px; margin: 10px;">
        No, Reject
      </a>

      <p style="color: #777; font-size: 12px;">
        These links expire in 24 hours.
      </p>

      <p>Best regards,<br>HCS Support Team</p>
    </div>
  `,
      });

    } catch (emailError) {
      console.error("Welcome Email Error:", emailError);

      await UserModel.deleteOne({
        _id: newUser._id,
        isEmailVerified: false,
      });

      return res.status(500).send({
        message: "Failed to send verification email. Please try again.",
      });
    }

    res.send({ message: "User Registered" });
  } catch (error) {
    res.send({ message: "Register Error: " + error });
  }
});

// Email Verification API
app.get("/verify-email", async (req, res) => {
  try {
    const { token, action } = req.query;

    if (!token || !["yes", "no"].includes(action)) {
      return res.status(400).send("Invalid verification link.");
    }

    const user = await UserModel.findOne({
      emailVerificationToken: token,
      emailVerificationExpiry: { $gt: new Date() },
      isEmailVerified: false,
    });

    if (!user) {
      return res.status(400).send("Invalid or expired verification link.");
    }

    if (action === "yes") {
      user.isEmailVerified = true;
      user.emailVerificationToken = undefined;
      user.emailVerificationExpiry = undefined;

      await user.save();

      return res.send("Email confirmed successfully! You can now log in.");
    }

    if (action === "no") {

      if (user.role === "center") {
        await CenterModel.deleteOne({
          email: user.email
        });
      }

      await UserModel.deleteOne({
        _id: user._id
      });

      return res.send("Registration rejected successfully.");
    }

  } catch (error) {
    console.error("Email Verification Error:", error);
    res.status(500).send("Email verification failed.");
  }
});


// Register Center API
app.post("/register-center", async (req, res) => {
  try {
    const { username, email, phone, crNumber, password } = req.body;

    const user = await UserModel.findOne({ email });

    if (user) {
      return res.send({ message: "Center Exists" });
    }

    // Check duplicate center name (case-insensitive)
    const existingCenter = await CenterModel.findOne({
      centerName: new RegExp(`^${escapeRegex(username.trim())}$`, "i"),
    });

    if (existingCenter) {
      return res.send({
        message: "Center name already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const newCenter = new UserModel({
      username,
      email,
      phone,
      password: hashedPassword,
      role: "center",
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpiry: verificationExpiry,
    });

    await newCenter.save();
    const confirmUrl = `${SERVER_URL}/verify-email?token=${verificationToken}&action=yes`;
    const rejectUrl = `${SERVER_URL}/verify-email?token=${verificationToken}&action=no`;

    const centerRecord = await CenterModel.create({
      centerName: username,
      email,
      phone,
      crNumber,
      image: "",
      isActive: "true",
      location: "",
    });

    newCenter.centerId = centerRecord._id;
    await newCenter.save();

    // Send Welcome Email to Center
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "HCS - Confirm Your Center Registration",
        html: `
    <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
      <h2 style="color: #4F8577;">
        Welcome to Holistic Centers (HCS)!
      </h2>

      <p>Hello ${username.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")},</p>

      <p>Your center registration request has been received.</p>
      <p>Please confirm your email to activate your center account.</p>

      <a href="${confirmUrl}"
         style="display: inline-block; background: #4F8577;
                color: white; padding: 12px 28px;
                text-decoration: none; border-radius: 8px;
                margin: 10px;">
        Yes, Confirm
      </a>

      <a href="${rejectUrl}"
         style="display: inline-block; background: #C75B52;
                color: white; padding: 12px 28px;
                text-decoration: none; border-radius: 8px;
                margin: 10px;">
        No, Reject
      </a>

      <p style="color: #777; font-size: 12px;">
        These links expire in 24 hours.
      </p>

      <p>Best regards, HCS Support Team</p>
    </div>
  `,
      });

    } catch (emailError) {
      console.error("Center Welcome Email Error:", emailError);

      await CenterModel.deleteOne({
        email: newCenter.email,
      });

      await UserModel.deleteOne({
        _id: newCenter._id,
        isEmailVerified: false,
      });

      return res.status(500).send({
        message: "Failed to send verification email. Please try again.",
      });
    }

    res.send({ message: "success" });
  } catch (error) {
    res.send({ message: "Center Register Error: " + error.message });
  }
});


// Login API
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findOne({ email });

    // user login
    if (!user) {
      return res.send({
        message: "Invalid Email",
      });
    }

    // Check Email Verification for center and user
    if (["customer", "center"].includes(user.role?.toLowerCase()) && user.isEmailVerified === false) {
      return res.send({
        message: "Please confirm your email before logging in.",
      });
    }

    // admin & center login
    if (user.role === "admin" || user.role === "center") {

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.send({
          message: "Email or Password Invalid",
        });
      }

      return res.send({
        message: "success",
        user: user,
      });
    }

    // user login
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.send({
        message: "Invalid Password",
      });
    }

    res.send({
      message: "success",
      user: user,
    });

  } catch (error) {
    res.send({
      message: "Login Error: " + error.message,
    });
  }
});

// Forgot Password API
app.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const user = await UserModel.findOne({ email });

    if (!user) {
      return res.send({ message: "Email not found" });
    }

    // generate 6 digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetCode = code;
    user.resetCodeExpiry = Date.now() + 15 * 60 * 1000;

    await user.save();

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "HCS - Reset Password",
      html: `
    <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
      <h2 style="color: #4F8577;">Reset Your Password</h2>
      <p>We received a request to reset your password.</p>
      <p>Your verification code is:</p>
      <h1 style="color: #4F8577;">${code}</h1>
      <p>This code expires in 15 minutes.</p>
      <p>If you did not request this, please ignore this email.</p>
      <p>Best regards,<br>HCS Support Team</p>
    </div>
  `,
    });

    res.send({ message: "Reset code sent successfully" });

  } catch (error) {
    res.send({ message: "Email Error: " + error.message });
  }
});

// Request to Join API
app.post("/request-to-join", async (req, res) => {
  try {
    const { centerName, centerEmail, phoneNumber, crNumber } = req.body;

    if (!centerName || !centerEmail || !phoneNumber || !crNumber) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: "holisticcentersupport@gmail.com",
      replyTo: centerEmail,
      subject: "New Center Registration Request - HCS",
      text: `
New Request to Join

Center Name: ${centerName}
Center Email: ${centerEmail}
Phone Number: ${phoneNumber}
CR Number: ${crNumber}
      `,
    });

    res.json({
      message: "Request sent successfully"
    });

  } catch (error) {
    console.error("Request to Join Error:", error);
    res.status(500).json({
      message: "Failed to send request"
    });
  }
});


// Reset Password API
app.post("/reset-password", async (req, res) => {
  try {
    const { email, code, password } = req.body;

    const user = await UserModel.findOne({
      email,
      resetCode: code,
      resetCodeExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return res.send({ message: "Invalid or expired code" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    user.resetCode = undefined;
    user.resetCodeExpiry = undefined;

    await user.save();

    res.send({ message: "Password updated successfully" });
  } catch (error) {
    res.send({ message: "Reset Error: " + error.message });
  }
});

// ================= Center Profile =================

// Get center data (without password) + the CR number the admin registered
app.get("/center/:id", async (req, res) => {
  try {
    const center = await UserModel.findOne({
      _id: req.params.id,
      role: "center",
    }).select("-password -resetCode -resetCodeExpiry");

    if (!center) return res.send({ message: "Center not found" });

    res.send({ message: "success", center: await centerProfileData(center) });
  } catch (error) {
    res.send({ message: "Get Center Error: " + error.message });
  }
});

// ================= Center profile update =================
// A phone number: 8 digits, numbers only, starts with 9 or 7
const PHONE_RE = /^[79]\d{7}$/;

// The CENTER record (the one the admin and the customers read) of a center account
async function findCenterRecord(user) {
  if (user.email && user.email.trim()) {
    const byEmail = await CenterModel.findOne({
      email: new RegExp(`^${escapeRegex(user.email.trim())}$`, "i"),
    });
    if (byEmail) return byEmail;
  }

  if (user.username && user.username.trim()) {
    return CenterModel.findOne({
      centerName: new RegExp(`^${escapeRegex(user.username.trim())}$`, "i"),
    });
  }

  return null;
}

// Keeps the CENTER record in step with the account profile (phone, image, locations)
async function syncCenterRecord(user) {
  const record = await findCenterRecord(user);
  if (!record) return;

  const set = {
    image: user.image || "",
    location: (user.locations || []).map((l) => l.name).join(", "),
  };
  if (user.phone) set.phone = user.phone;
  if (!record.email && user.email) set.email = user.email;

  // updateOne does not run the "required" check, so older records without a CR number still sync
  await CenterModel.updateOne({ _id: record._id }, { $set: set });
}


// Profile data of a center account + its CR number.
// The CR number is entered by the admin when the center is registered (CENTER record).
async function centerProfileData(user) {
  let record = user.centerId ? await CenterModel.findById(user.centerId) : null;
  if (!record) record = await findCenterRecord(user);

  return { ...user.toObject(), crNumber: record?.crNumber || "" };
}

// Map coordinates are stored as "latitude, longitude" and restricted to Muscat.
const MUSCAT_AREA_SERVER = [
  [23.38, 57.28], [23.44, 57.48], [23.48, 57.72], [23.45, 57.91],
  [23.42, 58.08], [23.46, 58.28], [23.52, 58.49], [23.62, 58.67],
  [23.78, 58.62], [23.83, 58.37], [23.82, 58.12], [23.78, 57.88],
  [23.72, 57.64], [23.62, 57.42], [23.50, 57.30],
];

function parseLocationCoordinates(value) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng, normalized: `${lat.toFixed(6)},${lng.toFixed(6)}` };
}

function isInsideMuscatServer(lat, lng) {
  let inside = false;
  for (let i = 0, j = MUSCAT_AREA_SERVER.length - 1; i < MUSCAT_AREA_SERVER.length; j = i++) {
    const [yi, xi] = MUSCAT_AREA_SERVER[i];
    const [yj, xj] = MUSCAT_AREA_SERVER[j];
    if (((xi > lng) !== (xj > lng)) && lat < ((yj - yi) * (lng - xi)) / ((xj - xi) || 1e-12) + yi) inside = !inside;
  }
  return inside;
}

const googleMapUrl = ({ lat, lng }) => `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;

// Only what the center sends is changed. Everything else stays exactly as it is saved.
app.put("/center/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.send({ message: "Center not found" });

    const center = await UserModel.findOne({ _id: req.params.id, role: "center" });
    if (!center) return res.send({ message: "Center not found" });

    const body = req.body || {};
    const updates = {};
    const renamed = []; // treatments that must follow a renamed location

    // phone: required, and checked only when it really changes
    if (body.phone !== undefined) {
      const phone = String(body.phone ?? "").trim();
      if (!phone) return res.send({ message: "Invalid phone number" });

      if (phone !== (center.phone || "")) {
        if (!PHONE_RE.test(phone)) return res.send({ message: "Invalid phone number" });
        updates.phone = phone;
      }
    }

    if (body.image !== undefined) {
      const imageErr = checkImage(body.image);
      if (imageErr) return res.send({ message: imageErr });
      updates.image = body.image || "";
    }

    if (body.description !== undefined) {
      updates.description = String(body.description ?? "");
    }

    if (body.locations !== undefined) {
      if (!Array.isArray(body.locations)) return res.send({ message: "Invalid locations" });

      const oldLocations = (center.locations || []).map((l) => ({
        id: String(l._id),
        name: l.name,
        coordinates: l.coordinates || "",
      }));

      const rows = [];
      const usedIds = new Set();

      for (const l of body.locations) {
        const name = String(l?.name ?? "").replace(/\s+/g, " ").trim();
        const point = parseLocationCoordinates(String(l?.coordinates ?? ""));

        if (!name && !l?.coordinates) continue; // empty row
        if (!name || !point) return res.send({ message: "Each location needs a name and map coordinates" });
        if (!isInsideMuscatServer(point.lat, point.lng)) return res.send({ message: "Choose a location inside Muscat" });

        // a saved location keeps its id, so a rename can be followed in the treatments
        let old = oldLocations.find((o) => o.id === String(l?._id ?? ""));
        if (old && usedIds.has(old.id)) old = undefined;
        if (old) usedIds.add(old.id);

        rows.push({ old, name, coordinates: point.normalized, mapUrl: googleMapUrl(point) });
      }

      const seen = new Set();
      for (const r of rows) {
        const key = r.name.toLowerCase();
        if (seen.has(key)) return res.send({ message: "Location names must be different" });
        seen.add(key);
      }

      const coordinateSet = new Set();
      for (const row of rows) {
        if (coordinateSet.has(row.coordinates)) {
          return res.send({ message: "This map location is already used by another branch" });
        }
        coordinateSet.add(row.coordinates);
      }

      // Prevent another center from registering the same map point.
      const otherCenters = await UserModel.find({ _id: { $ne: center._id }, role: "center" }).select("locations");
      const otherPoints = new Set();
      for (const other of otherCenters) {
        for (const location of other.locations || []) {
          const point = parseLocationCoordinates(location.coordinates || "");
          if (point) otherPoints.add(point.normalized);
        }
      }
      if (rows.some((row) => otherPoints.has(row.coordinates))) {
        return res.send({ message: "This map location is already used by another center" });
      }

      // a location that still has doctors cannot be removed (rename is fine: doctors follow the location id)
      const keptIds = new Set(rows.filter((r) => r.old).map((r) => r.old.id));
      const removedIds = oldLocations.filter((o) => !keptIds.has(o.id)).map((o) => o.id);
      if (removedIds.length > 0) {
        const hasDoctors = await DoctorModel.exists({
          centerId: center._id,
          locationId: { $in: removedIds },
          isActive: { $ne: false },
        });
        if (hasDoctors) {
          return res.send({ message: "This location has doctors. Move or delete the doctors first." });
        }
      }

      const finalNames = new Set(rows.map((r) => r.name));
      const renameMap = new Map();
      rows.forEach((r) => {
        if (r.old && r.old.name !== r.name) renameMap.set(r.old.name, r.name);
      });

      // treatments that use a location of this center
      const oldNames = new Set(oldLocations.map((o) => o.name));
      const treatments = await TreatmentModel.find({ centerId: center._id }).select("location");

      for (const tr of treatments) {
        if (!oldNames.has(tr.location)) continue; // an older treatment with free text is not touched

        const newName = renameMap.has(tr.location) ? renameMap.get(tr.location) : tr.location;
        if (!finalNames.has(newName)) {
          return res.send({
            message: "This location is used in a treatment. Change the treatment's location first.",
          });
        }
        if (newName !== tr.location) renamed.push({ id: tr._id, location: newName });
      }

      updates.locations = rows.map((r) =>
        r.old
          ? { _id: r.old.id, name: r.name, coordinates: r.coordinates, mapUrl: r.mapUrl }
          : { name: r.name, coordinates: r.coordinates, mapUrl: r.mapUrl }
      );
    }

    let saved = center;
    if (Object.keys(updates).length > 0) {
      saved = await UserModel.findByIdAndUpdate(center._id, { $set: updates }, { new: true });
    }

    if (renamed.length > 0) {
      await TreatmentModel.bulkWrite(
        renamed.map((r) => ({
          updateOne: { filter: { _id: r.id }, update: { $set: { location: r.location } } },
        }))
      );
    }

    // the admin and the customers read the CENTER record: keep it in step
    try {
      await syncCenterRecord(saved);
    } catch (syncError) {
      console.log("Center sync error:", syncError.message);
    }

    const result = await UserModel.findById(center._id).select("-password -resetCode -resetCodeExpiry");
    res.send({ message: "success", center: await centerProfileData(result) });
  } catch (error) {
    res.send({ message: "Update Center Error: " + error.message });
  }
});

// Get all centers from MongoDB
app.get("/admin/centers", async (req, res) => {
  try {
    const centers = await CenterModel.find({});

    const centersWithStatus = await Promise.all(
      centers.map(async (center) => {
        const user = await findCenterUser(center);

        return {
          ...center.toObject(),
          isBlocked: user?.isBlocked === true,
        };
      })
    );

    res.status(200).json(centersWithStatus);
  } catch (error) {
    console.error("Get Centers Error:", error);
    res.status(500).json({
      message: "Failed to fetch centers",
    });
  }
});


// Get monthly bookings per center
app.get("/admin/bookings/monthly", async (req, res) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        message: "Month and year are required",
      });
    }

    const monthNumber = String(month).padStart(2, "0");
    const datePrefix = `${year}-${monthNumber}-`;

    const bookings = await BookingModel.find({
      date: { $regex: `^${datePrefix}` },
    });

    const centers = await CenterModel.find({});

    const result = await Promise.all(
      centers.map(async (center) => {
        const centerUser = await findCenterUser(center);

        const total = centerUser
          ? bookings.filter(
            (booking) =>
              booking.centerId.toString() === centerUser._id.toString()
          ).length
          : 0;

        return {
          centerId: center._id,
          centerName: center.centerName,
          total,
        };
      })
    );

    res.json(result);
  } catch (error) {
    console.error("Monthly Bookings Error:", error);
    res.status(500).json({
      message: "Failed to fetch monthly bookings",
    });
  }
});

// Update Center Name
app.put("/admin/centers/:id", async (req, res) => {
  try {
    const { centerName } = req.body;

    if (!centerName || !centerName.trim()) {
      return res.status(400).json({
        message: "Center name is required",
      });
    }

    // Check duplicate center name (case-insensitive)
    const existingCenter = await CenterModel.findOne({
      _id: { $ne: req.params.id },
      centerName: new RegExp(`^${escapeRegex(centerName.trim())}$`, "i"),
    });

    if (existingCenter) {
      return res.status(409).json({
        message: "Center name already exists.",
      });
    }

    const updatedCenter = await CenterModel.findByIdAndUpdate(
      req.params.id,
      { centerName: centerName.trim() },
      { new: true, runValidators: true }
    );

    if (!updatedCenter) {
      return res.status(404).json({
        message: "Center not found",
      });
    }

    res.status(200).json({
      message: "Center updated successfully",
      center: updatedCenter,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update center",
    });
  }
});

// Block / Unblock Center
app.put("/admin/centers/:id/block", async (req, res) => {
  try {
    const center = await CenterModel.findById(req.params.id);

    if (!center) {
      return res.status(404).json({
        message: "Center not found",
      });
    }

    const user = await findCenterUser(center);

    if (!user) {
      return res.status(404).json({
        message: "Center account not found",
      });
    }

    const newStatus = user.isBlocked !== true;

    await UserModel.updateOne(
      { _id: user._id, role: "center" },
      { $set: { isBlocked: newStatus } }
    );

    res.json({
      message: "success",
      isBlocked: newStatus,
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to update center status",
    });
  }
});

// Delete Center
app.delete("/admin/centers/:id", async (req, res) => {
  try {
    const deletedCenter = await CenterModel.findByIdAndDelete(req.params.id);

    if (!deletedCenter) {
      return res.status(404).json({
        message: "Center not found",
      });
    }

    res.status(200).json({
      message: "Center deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete center",
    });
  }
});

// Get total customers
app.get("/admin/customers/count", async (req, res) => {
  try {
    const totalCustomers = await UserModel.countDocuments({
      role: "customer",
    });

    res.status(200).json({ totalCustomers });
  } catch (error) {
    console.error("Get Customers Count Error:", error);
    res.status(500).json({
      message: "Failed to fetch customers count",
    });
  }
});

// Get customers from MongoDB
app.get("/admin/customers", async (req, res) => {
  try {
    const customers = await UserModel.find({ role: "customer" })
      .select("username email");

    res.status(200).json(customers);
  } catch (error) {
    console.error("Get Customers Error:", error);
    res.status(500).json({
      message: "Failed to fetch customers",
    });
  }
});

// Customer and Admin Messages
const MessageSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "USER",
      required: true,
    },
    customerName: String,
    sender: {
      type: String,
      enum: ["user", "admin"],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const MessageModel = mongoose.model("MESSAGE", MessageSchema, "MESSAGE");

// Send Message
app.post("/messages", async (req, res) => {
  try {
    const { customerId, customerName, sender, text } = req.body;

    if (!customerId || !text?.trim() || !["user", "admin"].includes(sender)) {
      return res.status(400).send({ message: "Invalid message data" });
    }

    const message = await MessageModel.create({
      customerId,
      customerName,
      sender,
      text: text.trim(),
    });

    res.send({ message: "success", data: message });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Get All Messages for Admin
app.get("/messages", async (req, res) => {
  try {
    const messages = await MessageModel.find().sort({ createdAt: 1 });

    res.send({
      message: "success",
      messages,
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Mark Customer Messages as Read
app.put("/messages/read/:customerId", async (req, res) => {
  try {
    await MessageModel.updateMany(
      {
        customerId: req.params.customerId,
        sender: "user",
        isRead: { $ne: true },
      },
      { $set: { isRead: true } }
    );

    res.send({ message: "success" });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// Mark Admin Messages as Read by Customer
app.put("/messages/read-admin/:customerId", async (req, res) => {
  try {
    await MessageModel.updateMany(
      {
        customerId: req.params.customerId,
        sender: "admin",
        isRead: { $ne: true },
      },
      { $set: { isRead: true } }
    );

    res.send({ message: "success" });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// ================= Doctor =================
// Text helpers: remove extra spaces, and a lower case key to compare names / specialties
const cleanText = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const textKey = (v) => cleanText(v).normalize("NFKC").toLowerCase();

const DoctorSchema = new mongoose.Schema(
  {
    // centerId = the _id of the center's login account in the USER collection
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "USER",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, required: true },       // lower case name
    specialty: { type: String, trim: true, default: "" },
    specialtyKey: { type: String, default: "" },     // lower case specialty
    // the branch (a saved location of the center, by id) where the doctor works: one branch per doctor
    locationId: { type: mongoose.Schema.Types.ObjectId },
    // a doctor who left the center is not deleted: he stays as a former doctor (bookings + statistics)
    isActive: { type: Boolean, default: true },
    deletedAt: Date,
  },
  { timestamps: true }
);

// the same name + the same specialty cannot be registered twice in one center
// (the same name with a different specialty is allowed)
DoctorSchema.index({ centerId: 1, nameKey: 1, specialtyKey: 1 }, { unique: true });

const DoctorModel = mongoose.model("DOCTOR", DoctorSchema, "DOCTOR");

// Add a doctor to a center (name, specialty and branch are all required)

// the name of every saved location of a center: locationId -> name
async function centerLocationMap(centerId) {
  const center = await UserModel.findOne({ _id: centerId, role: "center" }).select("locations");
  const map = new Map((center?.locations || []).map((l) => [String(l._id), l.name]));
  return { center, map };
}

// a doctor as the pages need it: with the name of his branch
function doctorView(doc, map) {
  const d = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return { ...d, locationName: d.locationId ? map.get(String(d.locationId)) || "" : "" };
}

// A name that is shared by two doctors of the center cannot be used to find old slots / bookings
async function legacyNameAllowed(doctor) {
  const shared = await DoctorModel.exists({
    centerId: doctor.centerId,
    nameKey: doctor.nameKey,
    _id: { $ne: doctor._id },
  });
  return !shared;
}

// the slots of a doctor inside the treatments (by id; old slots without an id by name)
const doctorSlotQuery = (doctor, legacy) =>
  legacy
    ? { $or: [{ doctorId: doctor._id }, { doctorId: { $exists: false }, doctor: doctor.name }] }
    : { doctorId: doctor._id };

const slotIsOfDoctor = (slot, doctor, legacy) =>
  slot.doctorId
    ? String(slot.doctorId) === String(doctor._id)
    : legacy && textKey(slot.doctor) === doctor.nameKey;

app.post("/doctors", async (req, res) => {
  try {
    const { centerId, name, specialty, locationId } = req.body;

    if (!mongoose.isValidObjectId(centerId)) return res.send({ message: "Invalid center" });

    const cleanName = cleanText(name);
    if (!cleanName) return res.send({ message: "Doctor name is required" });

    const cleanSpecialty = cleanText(specialty);
    if (cleanSpecialty.length < 2) return res.send({ message: "Specialty is required" });

    const { center, map } = await centerLocationMap(centerId);
    if (!center) return res.send({ message: "Center not found" });

    // every doctor belongs to exactly one branch of the center
    if (!mongoose.isValidObjectId(locationId) || !map.has(String(locationId))) {
      return res.send({ message: "Choose the doctor's location" });
    }

    const nameKey = textKey(cleanName);
    const specialtyKey = textKey(cleanSpecialty);

    const existing = await DoctorModel.findOne({ centerId, nameKey, specialtyKey });
    if (existing && existing.isActive !== false) {
      return res.send({ message: "This doctor is already registered with the same specialty" });
    }

    let doctor;
    if (existing) {
      // a doctor who left the center earlier comes back: his old bookings stay linked to him
      existing.isActive = true;
      existing.deletedAt = undefined;
      existing.name = cleanName;
      existing.specialty = cleanSpecialty;
      existing.locationId = locationId;
      doctor = await existing.save();
    } else {
      doctor = await DoctorModel.create({
        centerId,
        name: cleanName,
        nameKey,
        specialty: cleanSpecialty,
        specialtyKey,
        locationId,
        isActive: true,
      });
    }

    res.send({ message: "success", doctor: doctorView(doctor, map) });
  } catch (error) {
    if (error.code === 11000) {
      return res.send({ message: "This doctor is already registered with the same specialty" });
    }
    res.send({ message: "Add Doctor Error: " + error.message });
  }
});

// Doctors of one center. By default only the doctors who work in the center now.
// ?all=1 also returns the doctors who left (the dashboard needs them for the statistics).
app.get("/doctors/center/:centerId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.centerId)) {
      return res.send({ message: "Invalid center" });
    }

    const filter = { centerId: req.params.centerId };
    if (req.query.all !== "1") filter.isActive = { $ne: false };

    const { map } = await centerLocationMap(req.params.centerId);
    const doctors = await DoctorModel.find(filter).sort({ name: 1, specialty: 1 }).lean();

    res.send({ message: "success", doctors: doctors.map((d) => doctorView(d, map)) });
  } catch (error) {
    res.send({ message: "Get Doctors Error: " + error.message });
  }
});

// Change the branch of a doctor. Not allowed while a treatment of another branch uses him.
app.put("/doctors/:id/location", async (req, res) => {
  try {
    const { centerId, locationId } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) return res.send({ message: "Doctor not found" });

    const doctor = await DoctorModel.findById(req.params.id);
    if (!doctor || doctor.isActive === false) return res.send({ message: "Doctor not found" });

    if (!centerId || String(doctor.centerId) !== String(centerId)) {
      return res.send({ message: "Doctor not found" });
    }

    const { map } = await centerLocationMap(doctor.centerId);
    if (!mongoose.isValidObjectId(locationId) || !map.has(String(locationId))) {
      return res.send({ message: "Choose the doctor's location" });
    }

    const newName = map.get(String(locationId));
    const legacy = await legacyNameAllowed(doctor);
    const treatments = await TreatmentModel.find({
      centerId: doctor.centerId,
      slots: { $elemMatch: doctorSlotQuery(doctor, legacy) },
    }).select("location");

    if (treatments.some((tr) => tr.location !== newName)) {
      return res.send({
        message: "This doctor is used in a treatment at another location. Change that treatment first.",
      });
    }

    await DoctorModel.updateOne({ _id: doctor._id }, { $set: { locationId } });

    const saved = await DoctorModel.findById(doctor._id);
    res.send({ message: "success", doctor: doctorView(saved, map) });
  } catch (error) {
    res.send({ message: "Update Doctor Error: " + error.message });
  }
});

// Delete a doctor: /doctors/:id?centerId=...
// - a doctor with upcoming bookings cannot be deleted
// - otherwise he is removed from the treatment schedules (new appointments), but his record stays
//   as a former doctor, so the old bookings and the statistics keep his name
app.delete("/doctors/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.send({ message: "Doctor not found" });

    const doctor = await DoctorModel.findById(req.params.id);
    if (!doctor || doctor.isActive === false) return res.send({ message: "Doctor not found" });

    if (!req.query.centerId || String(doctor.centerId) !== String(req.query.centerId)) {
      return res.send({ message: "Doctor not found" });
    }

    const legacy = await legacyNameAllowed(doctor);

    // upcoming bookings (today or later) that were not cancelled
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = await BookingModel.countDocuments({
      centerId: doctor.centerId,
      status: { $ne: "cancelled" },
      date: { $gte: today },
      ...doctorSlotQuery(doctor, legacy),
    });
    if (upcoming > 0) {
      return res.send({
        message: "DOCTOR_HAS_BOOKINGS:" + JSON.stringify({ doctor: doctor.name, count: upcoming }),
      });
    }

    // remove the doctor from the schedules of all treatments of the center
    const treatments = await TreatmentModel.find({
      centerId: doctor.centerId,
      slots: { $elemMatch: doctorSlotQuery(doctor, legacy) },
    }).lean();

    for (const tr of treatments) {
      const slots = tr.slots.filter((s) => !slotIsOfDoctor(s, doctor, legacy));
      await TreatmentModel.updateOne({ _id: tr._id }, { $set: { slots } });
    }

    await DoctorModel.updateOne(
      { _id: doctor._id },
      { $set: { isActive: false, deletedAt: new Date() } }
    );

    res.send({ message: "success", treatmentsUpdated: treatments.length });
  } catch (error) {
    res.send({ message: "Delete Doctor Error: " + error.message });
  }
});


// ================= Treatment =================
const TreatmentSchema = new mongoose.Schema(
  {
    isMaster: { type: Boolean, default: false },
    masterTreatmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TREATMENT",
      default: null,
    },
    name: { type: String, required: true },
    price: {
      type: Number,
      required: function () { return !this.isMaster; },
    },
    duration: {
      type: Number,
      required: function () { return !this.isMaster; },
    },
    location: String,
    category: String,
    image: String,
    description: String,
    workDays: { type: [Number], default: [0, 1, 2, 3, 4, 6] }, // 0=Sun ... 6=Sat (Friday off)
    slots: [
      {
        start: { type: String, required: true }, // "09:00"
        end: { type: String, required: true },   // "09:45"
        doctor: { type: String, required: true },
        doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "DOCTOR" },
      },
    ],
    // centerId = the _id of the center's login account in the USER collection
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "USER",
      required: function () { return !this.isMaster; },
    },
  },
  { timestamps: true }
);

const TreatmentModel = mongoose.model("TREATMENT", TreatmentSchema, "TREATMENT");
// Get Admin Treatment List
app.get("/admin/treatments", async (req, res) => {
  try {
    const treatments = await TreatmentModel.find({
      isMaster: true,
    }).sort({ name: 1 });

    res.send({ message: "success", treatments });
  } catch (error) {
    res.status(500).send({
      message: "Get Admin Treatments Error: " + error.message,
    });
  }
});


// Admin - Add Treatment
app.post("/admin/treatments", async (req, res) => {
  try {
    const name = (req.body.name || "").trim();

    if (!name) {
      return res.send({ message: "Treatment name is required" });
    }

    const existing = await TreatmentModel.findOne({
      isMaster: true,
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });

    if (existing) {
      return res.send({ message: "Treatment already exists" });
    }

    const treatment = await TreatmentModel.create({
      name,
      isMaster: true,
    });

    res.send({ message: "success", treatment });
  } catch (error) {
    res.status(500).send({
      message: "Add Treatment Error: " + error.message,
    });
  }
});

// Admin - Edit Treatment
app.put("/admin/treatments/:id", async (req, res) => {
  try {
    const name = (req.body.name || "").trim();

    if (!name) {
      return res.send({ message: "Treatment name is required" });
    }

    const treatment = await TreatmentModel.findOne({
      _id: req.params.id,
      isMaster: true,
    });

    if (!treatment) {
      return res.send({ message: "Treatment not found" });
    }

    const existing = await TreatmentModel.findOne({
      isMaster: true,
      _id: { $ne: treatment._id },
      name: {
        $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    });

    if (existing) {
      return res.send({ message: "Treatment already exists" });
    }

    treatment.name = name;
    await treatment.save();

    await TreatmentModel.updateMany(
      {
        masterTreatmentId: treatment._id,
        isMaster: false,
      },
      {
        $set: { name: name },
      }
    );

    res.send({ message: "success", treatment });
  } catch (error) {
    res.status(500).send({
      message: "Edit Treatment Error: " + error.message,
    });
  }
});


// Search centers by center name or treatment name
app.get("/search-centers", async (req, res) => {
  try {
    const search = (req.query.q || "").trim();

    const centers = await CenterModel.find({
      centerName: { $regex: search, $options: "i" }
    });

    const treatments = await TreatmentModel.find({
      name: { $regex: search, $options: "i" }
    }).populate("centerId", "username email");

    res.json({ centers, treatments });
  } catch (error) {
    res.status(500).json({ message: "Search failed" });
  }
});

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MIN_GAP = 5; // minutes between two slots (same treatment, or the same doctor in two treatments)

const toMin = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

// a doctor is identified by id (old slots without an id fall back to the name)
const slotDoctorKey = (s) =>
  s.doctorId ? String(s.doctorId) : "name:" + textKey(s.doctor);

function sameDoctor(a, b) {
  if (a.doctorId && b.doctorId) return String(a.doctorId) === String(b.doctorId);
  return textKey(a.doctor) === textKey(b.doctor);
}

function checkSlots(slots, duration) {
  if (!Array.isArray(slots) || slots.length === 0) {
    return "At least one time slot is required";
  }

  for (const s of slots) {
    if (!TIME_RE.test(s.start || "") || !TIME_RE.test(s.end || "")) {
      return "Invalid time format";
    }

    if (s.start >= s.end) {
      return "Slot end time must be after start time";
    }

    if (!s.doctor || !s.doctor.trim()) {
      return "Each slot needs a doctor name";
    }

    if (toMin(s.start) < 8 * 60 || toMin(s.end) > 22 * 60) {
      return "Appointments must start at or after 08:00 AM and finish by 10:00 PM";
    }
  }

  // the same doctor cannot have two overlapping slots
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i], b = slots[j];
      if (slotDoctorKey(a) === slotDoctorKey(b) && a.start < b.end && b.start < a.end) {
        return `Overlapping slots for ${a.doctor.trim()}`;
      }
    }
  }

  // every slot is exactly as long as the treatment
  const dur = Number(duration);
  if (Number.isFinite(dur) && dur > 0) {
    for (const s of slots) {
      if (toMin(s.end) - toMin(s.start) !== dur) {
        return "Slot length must match the treatment duration";
      }
    }
  }

  // at least MIN_GAP minutes between any two slots of the treatment
  const sorted = [...slots].sort((a, b) => toMin(a.start) - toMin(b.start));
  for (let i = 1; i < sorted.length; i++) {
    if (toMin(sorted[i].start) - toMin(sorted[i - 1].end) < MIN_GAP) {
      return "Time slots must be at least 5 minutes apart";
    }
  }

  return null;
}

// Every doctor in the slots must be registered in the same center AND work in the treatment's location.
// Returns { error } or { slots } where every slot has the doctor's real name + doctorId.
async function resolveSlotDoctors(centerId, slots, locationName) {
  if (!mongoose.isValidObjectId(centerId)) return { error: "Invalid center" };
  if (!Array.isArray(slots) || slots.length === 0) {
    return { error: "At least one time slot is required" };
  }

  // the branch of the treatment (a saved location of the center)
  const { map } = await centerLocationMap(centerId);
  const wanted = String(locationName ?? "").trim();
  let locationId = null;
  for (const [id, name] of map) {
    if (name === wanted) locationId = id;
  }
  if (!locationId) return { error: "Choose a location from your saved locations" };

  // only the doctors who work in the center now
  const doctors = await DoctorModel.find({ centerId, isActive: { $ne: false } });
  const byId = new Map(doctors.map((d) => [String(d._id), d]));
  const resolved = [];

  for (const s of slots) {
    const name = cleanText(s?.doctor);
    let doc = null;

    if (s?.doctorId) {
      doc = byId.get(String(s.doctorId)) || null;
    } else if (name) {
      // old clients / old data: match by name, only if the name is not shared by two doctors
      const matches = doctors.filter((d) => d.nameKey === textKey(name));
      if (matches.length > 1) {
        return { error: "Choose the doctor from the list (two doctors have the same name)" };
      }
      doc = matches[0] || null;
    } else {
      return { error: "Each slot needs a doctor name" };
    }

    if (!doc) return { error: "Choose a doctor from your registered doctors" };
    if (!doc.locationId) return { error: "Assign a location to this doctor first" };
    if (String(doc.locationId) !== locationId) {
      return { error: "This doctor does not work in this treatment's location" };
    }

    resolved.push({ start: s.start, end: s.end, doctor: doc.name, doctorId: doc._id });
  }

  return { slots: resolved };
}

// The same doctor cannot be in two treatments at the same time.
// Only treatments that share at least one working day are compared,
// and there must be MIN_GAP minutes between the two appointments.
async function checkDoctorConflicts(centerId, slots, workDays, excludeId) {
  const filter = { centerId };
  if (excludeId) filter._id = { $ne: excludeId };

  const others = await TreatmentModel.find(filter).select("name workDays slots");
  const myDays = new Set((workDays || []).map(Number));

  for (const other of others) {
    const shareDay = (other.workDays || []).some((d) => myDays.has(Number(d)));
    if (!shareDay) continue;

    for (const s of slots) {
      for (const os of other.slots || []) {
        if (!sameDoctor(s, os)) continue;

        const clash =
          toMin(s.start) < toMin(os.end) + MIN_GAP &&
          toMin(os.start) < toMin(s.end) + MIN_GAP;

        if (clash) {
          return (
            "DOCTOR_BUSY:" +
            JSON.stringify({
              doctor: s.doctor,
              treatment: other.name,
              start: os.start,
              end: os.end,
            })
          );
        }
      }
    }
  }

  return null;
}

// Runs once when the server starts: new doctor index, specialtyKey for old doctors,
// and doctorId for old treatment slots (matched by the doctor's name)
async function migrateDoctors() {
  try {
    // 1) specialtyKey for old doctors
    const doctors = await DoctorModel.find({}).lean();
    const keyOps = doctors
      .filter((d) => d.specialtyKey === undefined || d.specialtyKey === null)
      .map((d) => ({
        updateOne: {
          filter: { _id: d._id },
          update: { $set: { specialtyKey: textKey(d.specialty) } },
        },
      }));
    if (keyOps.length) await DoctorModel.bulkWrite(keyOps);

    // 2) remove the old index (name only) and build the new one (name + specialty)
    try {
      await DoctorModel.collection.dropIndex("centerId_1_nameKey_1");
      console.log("Old doctor index removed");
    } catch (e) {
      /* the old index does not exist (already removed) */
    }
    await DoctorModel.createIndexes();

    // 3) doctorId for old treatment slots
    const map = new Map(); // "centerId|nameKey" -> doctor id (null when the name is shared)
    for (const d of doctors) {
      const k = `${d.centerId}|${d.nameKey}`;
      map.set(k, map.has(k) ? null : d._id);
    }

    const treatments = await TreatmentModel.find({
      slots: { $elemMatch: { doctorId: { $exists: false } } },
    }).select("centerId slots").lean();

    const slotOps = [];
    for (const tr of treatments) {
      let changed = false;
      const slots = tr.slots.map((s) => {
        if (s.doctorId) return s;
        const id = map.get(`${tr.centerId}|${textKey(s.doctor)}`);
        if (!id) return s;
        changed = true;
        return { ...s, doctorId: id };
      });
      if (changed) {
        slotOps.push({ updateOne: { filter: { _id: tr._id }, update: { $set: { slots } } } });
      }
    }
    if (slotOps.length) await TreatmentModel.bulkWrite(slotOps);

    // 4) every doctor works in the center unless he was removed
    await DoctorModel.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });

    // 5) an old doctor gets the branch of his center when the center has only one branch
    const noBranch = await DoctorModel.find({ locationId: { $exists: false } }).select("centerId");
    if (noBranch.length) {
      const centerIds = [...new Set(noBranch.map((d) => String(d.centerId)))];
      const centerUsers = await UserModel.find({ _id: { $in: centerIds } }).select("locations");
      const onlyBranch = new Map();
      centerUsers.forEach((c) => {
        if ((c.locations || []).length === 1) onlyBranch.set(String(c._id), c.locations[0]._id);
      });
      const branchOps = noBranch
        .filter((d) => onlyBranch.has(String(d.centerId)))
        .map((d) => ({
          updateOne: {
            filter: { _id: d._id },
            update: { $set: { locationId: onlyBranch.get(String(d.centerId)) } },
          },
        }));
      if (branchOps.length) await DoctorModel.bulkWrite(branchOps);
    }

    // 6) old bookings get the doctorId (from the slot of the treatment, or from the unique doctor name)
    const allDoctors = await DoctorModel.find({}).select("centerId nameKey").lean();
    const idByName = new Map(); // "centerId|nameKey" -> doctor id (null when the name is shared)
    for (const d of allDoctors) {
      const k = `${d.centerId}|${d.nameKey}`;
      idByName.set(k, idByName.has(k) ? null : d._id);
    }

    const oldBookings = await BookingModel.find({
      doctorId: { $exists: false },
      doctor: { $type: "string", $ne: "" },
    }).select("centerId treatmentId slotStart doctor").lean();

    if (oldBookings.length) {
      const treatmentIds = [
        ...new Set(oldBookings.filter((b) => b.treatmentId).map((b) => String(b.treatmentId))),
      ];
      const trs = await TreatmentModel.find({ _id: { $in: treatmentIds } }).select("slots").lean();
      const trMap = new Map(trs.map((tr) => [String(tr._id), tr]));

      const bookingOps = [];
      for (const b of oldBookings) {
        const tr = b.treatmentId ? trMap.get(String(b.treatmentId)) : null;
        const slot = tr?.slots?.find(
          (s) => s.doctorId && s.start === b.slotStart && textKey(s.doctor) === textKey(b.doctor)
        );
        const id = slot?.doctorId || idByName.get(`${b.centerId}|${textKey(b.doctor)}`);
        if (id) {
          bookingOps.push({ updateOne: { filter: { _id: b._id }, update: { $set: { doctorId: id } } } });
        }
      }
      if (bookingOps.length) await BookingModel.bulkWrite(bookingOps);
    }

    console.log("Doctor migration done");
  } catch (error) {
    console.log("Doctor migration error:", error.message);
  }
}

// Every field of a treatment is required
function checkTreatmentFields(t) {
  const filled = (v) => typeof v === "string" && v.trim().length > 0;

  if (!filled(t.name)) return "Treatment name is required";

  const price = Number(t.price);
  if (!Number.isFinite(price) || price <= 0) return "A valid price is required";

  const duration = Number(t.duration);
  if (!Number.isInteger(duration) || duration <= 0) return "A valid duration is required";

  if (!filled(t.category)) return "Category is required";
  if (!filled(t.image)) return "Treatment image is required";
  if (!filled(t.location)) return "Location is required";
  if (!filled(t.description)) return "Description is required";

  if (
    !Array.isArray(t.workDays) ||
    t.workDays.length === 0 ||
    !t.workDays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
  ) {
    return "Select at least one working day";
  }

  return null;
}

// the location of a treatment must be one of the locations saved in the center's profile
async function checkTreatmentLocation(centerId, location) {
  if (!mongoose.isValidObjectId(centerId)) return "Invalid center";

  const center = await UserModel.findOne({ _id: centerId, role: "center" }).select("locations");
  const names = new Set((center?.locations || []).map((l) => l.name));

  if (!names.has(String(location ?? "").trim())) return "Choose a location from your saved locations";
  return null;
}

app.post("/treatments", async (req, res) => {
  try {
    const fieldErr = checkTreatmentFields(req.body);
    if (fieldErr) return res.send({ message: fieldErr });

    const locationErr = await checkTreatmentLocation(req.body.centerId, req.body.location);
    if (locationErr) return res.send({ message: locationErr });

    const imageErr = checkImage(req.body.image);
    if (imageErr) return res.send({ message: imageErr });

    // doctors are linked by id, so two doctors with the same name are never mixed up
    const resolved = await resolveSlotDoctors(req.body.centerId, req.body.slots, req.body.location);
    if (resolved.error) return res.send({ message: resolved.error });

    const err = checkSlots(resolved.slots, req.body.duration);
    if (err) return res.send({ message: err });

    // the same doctor cannot be in another treatment at the same time
    const conflict = await checkDoctorConflicts(
      req.body.centerId,
      resolved.slots,
      req.body.workDays,
      null
    );
    if (conflict) return res.send({ message: conflict });

    const treatment = new TreatmentModel({ ...req.body, slots: resolved.slots });
    await treatment.save();
    res.send({ message: "success", treatment });
  } catch (error) {
    res.send({ message: "Add Treatment Error: " + error.message });
  }
});

// Treatments of one center (must stay BEFORE /treatments/:id)
app.get("/treatments/center/:centerId", async (req, res) => {
  try {
    const treatments = await TreatmentModel.find({
      centerId: req.params.centerId,
    }).sort({ createdAt: -1 });
    res.send({ message: "success", treatments });
  } catch (error) {
    res.send({ message: "Get Treatments Error: " + error.message });
  }
});

app.get("/treatments/:id", async (req, res) => {
  try {
    const treatment = await TreatmentModel.findById(req.params.id);
    if (!treatment) return res.send({ message: "Treatment not found" });


    const center = await UserModel.findById(treatment.centerId)
      .select("username");

    res.send({
      message: "success",
      treatment: {
        ...treatment.toObject(),
        centerName: center?.username || "Unknown Center",
      },
    });
  } catch (error) {
    res.send({ message: "Get Treatment Error: " + error.message });
  }
});

app.put("/treatments/:id", async (req, res) => {
  try {
    const existing = await TreatmentModel.findById(req.params.id);
    if (!existing) return res.send({ message: "Treatment not found" });

    // every field must still be filled after the update
    const fieldErr = checkTreatmentFields({ ...existing.toObject(), ...req.body });
    if (fieldErr) return res.send({ message: fieldErr });

    // a new location must be one of the center's saved locations
    if (req.body.location !== undefined && req.body.location !== existing.location) {
      const locationErr = await checkTreatmentLocation(existing.centerId, req.body.location);
      if (locationErr) return res.send({ message: locationErr });
    }

    if (req.body.image !== undefined) {
      const imageErr = checkImage(req.body.image);
      if (imageErr) return res.send({ message: imageErr });
    }

    // the slots that will really be saved
    let slots = existing.slots.map((s) => ({
      start: s.start,
      end: s.end,
      doctor: s.doctor,
      doctorId: s.doctorId,
    }));

    // the doctors must work in the treatment's location (checked when the slots or the location change)
    const finalLocation = req.body.location !== undefined ? req.body.location : existing.location;
    const locationChanged = req.body.location !== undefined && req.body.location !== existing.location;

    if (req.body.slots !== undefined || locationChanged) {
      const input = req.body.slots !== undefined ? req.body.slots : slots;
      const resolved = await resolveSlotDoctors(existing.centerId, input, finalLocation);
      if (resolved.error) return res.send({ message: resolved.error });
      slots = resolved.slots;
      req.body.slots = resolved.slots;
    }

    // the schedule rules are checked whenever the slots or the duration change
    if (req.body.slots !== undefined || req.body.duration !== undefined) {
      const duration = req.body.duration !== undefined ? req.body.duration : existing.duration;
      const err = checkSlots(slots, duration);
      if (err) return res.send({ message: err });
    }

    // the doctor cannot be in another treatment at the same time
    // (checked whenever the slots, the working days or the duration change)
    if (
      req.body.slots !== undefined ||
      req.body.workDays !== undefined ||
      req.body.duration !== undefined
    ) {
      const workDays = req.body.workDays !== undefined ? req.body.workDays : existing.workDays;
      const conflict = await checkDoctorConflicts(existing.centerId, slots, workDays, existing._id);
      if (conflict) return res.send({ message: conflict });
    }

    const treatment = await TreatmentModel.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!treatment) return res.send({ message: "Treatment not found" });
    res.send({ message: "success", treatment });
  } catch (error) {
    res.send({ message: "Update Treatment Error: " + error.message });
  }
});

app.delete("/treatments/:id", async (req, res) => {
  try {
    await TreatmentModel.findByIdAndDelete(req.params.id);
    res.send({ message: "success" });
  } catch (error) {
    res.send({ message: "Delete Treatment Error: " + error.message });
  }
});

// ================= Booking =================
const BookingSchema = new mongoose.Schema(
  {
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "USER",
      required: true,
    },
    treatmentId: { type: mongoose.Schema.Types.ObjectId, ref: "TREATMENT" },
    treatmentName: { type: String, required: true },
    customerName: String,
    customerEmail: String,
    price: { type: Number, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: String,
    slotStart: String,
    slotEnd: String,
    doctor: String,
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "DOCTOR" },
    status: { type: String, default: "confirmed" },
    changeType: { type: String, default: "" },        // "edit" or "cancel"
    changeStatus: { type: String, default: "none" },  // none | pending | approved | rejected
  },
  { timestamps: true }
);

// One customer per treatment + date + slot (old bookings without a slot are ignored)
BookingSchema.index(
  { treatmentId: 1, date: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      slotStart: { $type: "string" },
      status: "confirmed",
    },
  }
);

const BookingModel = mongoose.model("BOOKING", BookingSchema, "BOOKING");

// A customer can have only ONE active booking per day (any center, any treatment).
// Cancelled bookings are not counted. The email is compared without caring about letter case.
const SAME_DAY_MESSAGE = "You already have another booking on this day.";
const SAME_DAY_MESSAGE_CENTER = "The customer already has another booking on this day.";

async function customerHasBookingOnDate(customerEmail, date, excludeBookingId) {
  const email = String(customerEmail || "").trim();
  if (!email || !date) return false;

  const filter = {
    customerEmail: new RegExp(`^${escapeRegex(email)}$`, "i"),
    date,
    status: { $ne: "cancelled" },
  };
  if (excludeBookingId) filter._id = { $ne: excludeBookingId };

  return !!(await BookingModel.exists(filter));
}

// Get all bookings of one center
app.get("/bookings/center/:centerId", async (req, res) => {
  try {
    const { centerId } = req.params;

    if (!mongoose.isValidObjectId(centerId)) {
      return res.status(400).json({ message: "Invalid center ID" });
    }

    const bookings = await BookingModel.find({
      centerId: centerId,
    }).sort({ date: -1, createdAt: -1 });

    res.json({
      message: "success",
      bookings,
    });
  } catch (error) {
    console.error("Get Center Bookings Error:", error);
    res.status(500).json({
      message: "Failed to load center bookings",
    });
  }
});


// Slots of a treatment on a specific date, with booked flag
app.get("/treatments/:id/availability/:date", async (req, res) => {
  try {
    const { id, date } = req.params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.send({ message: "Invalid date" });

    const treatment = await TreatmentModel.findById(id);
    if (!treatment) return res.send({ message: "Treatment not found" });

    const today = new Date().toISOString().slice(0, 10);
    const weekday = new Date(date + "T00:00:00Z").getUTCDay();

    if (date < today || !treatment.workDays.includes(weekday)) {
      return res.send({ message: "success", open: false, slots: [] });
    }

    // When a center edits an existing booking, do not mark that booking's
    // own slot as unavailable. The booking ID is optional for all other callers.
    const bookingId = req.query.bookingId;
    const bookedFilter = {
      treatmentId: id,
      date,
      status: { $ne: "cancelled" },
    };

    if (bookingId && mongoose.isValidObjectId(bookingId)) {
      const editingBooking = await BookingModel.findOne({
        _id: bookingId,
        treatmentId: id,
        date,
      }).select("_id");

      if (editingBooking) {
        bookedFilter._id = { $ne: editingBooking._id };
      }
    }

    const booked = await BookingModel.find(bookedFilter).select("slotStart");
    const bookedSet = new Set(booked.map((b) => b.slotStart));

    const slots = [...treatment.slots]
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => ({
        start: s.start,
        end: s.end,
        doctor: s.doctor,
        booked: bookedSet.has(s.start),
      }));

    res.send({ message: "success", open: true, slots });
  } catch (error) {
    res.send({ message: "Availability Error: " + error.message });
  }
});

// Add booking
app.post("/bookings", async (req, res) => {
  try {
    const { treatmentId, date, slotStart } = req.body;

    // old behaviour (test data without a treatment)
    if (!treatmentId) {
      const center = await UserModel.findById(req.body.centerId);

      if (!center) {
        return res.send({ message: "Center not found" });
      }

      if (center.isBlocked === true) {
        return res.send({
          message: "This center is temporarily unavailable for bookings. Please try again later.",
        });
      }

      if (await customerHasBookingOnDate(req.body.customerEmail, req.body.date)) {
        return res.send({ message: SAME_DAY_MESSAGE });
      }

      const booking = new BookingModel(req.body);
      await booking.save();
      return res.send({ message: "success", booking });
    }

    const treatment = await TreatmentModel.findById(treatmentId);
    if (!treatment) return res.send({ message: "Treatment not found" });
    // Prevent new bookings for blocked centers
    const blockedCenter = await UserModel.findById(treatment.centerId);

    if (blockedCenter && blockedCenter.isBlocked === true) {
      return res.send({
        message: "This center is temporarily unavailable for bookings. Please try again later.",
      });
    }

    const slot = treatment.slots.find((s) => s.start === slotStart);
    if (!slot) return res.send({ message: "Invalid time slot" });

    const today = new Date().toISOString().slice(0, 10);
    const weekday = new Date(date + "T00:00:00Z").getUTCDay();
    if (!date || date < today) return res.send({ message: "Invalid date" });
    if (!treatment.workDays.includes(weekday)) {
      return res.send({ message: "The center is closed on this day" });
    }

    // The same customer cannot have two bookings on the same day
    if (await customerHasBookingOnDate(req.body.customerEmail, date)) {
      return res.send({ message: SAME_DAY_MESSAGE });
    }

    const booking = new BookingModel({
      centerId: treatment.centerId,
      treatmentId: treatment._id,
      treatmentName: treatment.name,
      price: treatment.price,
      customerName: req.body.customerName,
      customerEmail: req.body.customerEmail,
      date,
      time: slot.start,
      slotStart: slot.start,
      slotEnd: slot.end,
      doctor: slot.doctor,
      doctorId: slot.doctorId,
    });
    await booking.save();
    res.send({ message: "success", booking });
  } catch (error) {
    if (error.code === 11000) {
      return res.send({ message: "This time slot is already booked" });
    }
    res.send({ message: "Add Booking Error: " + error.message });
  }
});

   



// Customer edits booking date and time
app.put("/bookings/:id/customer-edit", async (req, res) => {
  try {
    const { customerEmail, date, slotStart } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid booking ID" });
    }

    const booking = await BookingModel.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (!customerEmail || booking.customerEmail !== customerEmail) {
      return res.status(403).json({
        message: "This booking does not belong to you",
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
      !Number.isFinite(Date.parse(date + "T00:00:00Z")) ||
      new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ message: "Invalid date" });
    }

    const today = new Date().toISOString().slice(0, 10);

    if (date < today) {
      return res.status(400).json({
        message: "Cannot select a past date",
      });
    }

    const treatment = await TreatmentModel.findById(booking.treatmentId);

    if (!treatment) {
      return res.status(404).json({ message: "Treatment not found" });
    }

    const weekday = new Date(date + "T00:00:00Z").getUTCDay();

    if (!treatment.workDays.includes(weekday)) {
      return res.status(400).json({
        message: "The center is closed on this day",
      });
    }

    const slot = treatment.slots.find(
      (s) => s.start === slotStart
    );

    if (!slot) {
      return res.status(400).json({
        message: "Invalid time slot",
      });
    }

        // The same customer cannot have two bookings on the same day
    // (the booking that is being edited is not counted)
    if (await customerHasBookingOnDate(booking.customerEmail, date, booking._id)) {
      return res.status(409).json({ message: SAME_DAY_MESSAGE });
    }

    booking.date = date;
    booking.time = slot.start;
    booking.slotStart = slot.start;
    booking.slotEnd = slot.end;
    booking.doctor = slot.doctor;
    booking.doctorId = slot.doctorId;

    try {
      await booking.save();
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "This time slot is already booked",
        });
      }
      throw error;
    }

    res.json({ message: "success", booking });

  } catch (error) {
    res.status(500).json({
      message: "Update Booking Error: " + error.message,
    });
  }
});


// Get all bookings of one customer (booking history)
app.get("/bookings/customer/:email", async (req, res) => {
  try {
    const bookings = await BookingModel.find({
      customerEmail: req.params.email,
    }).sort({ date: -1 });

    const result = await Promise.all(
      bookings.map(async (booking) => {
        // Find the center login account using the booking centerId
        const centerUser = await UserModel.findOne({
          _id: booking.centerId,
          role: "center",
        }).select("username email centerId");

        let centerRecord = null;

        // First try the linked CENTER record ID
        if (centerUser?.centerId) {
          centerRecord = await CenterModel.findById(centerUser.centerId);
        }

        // Fallback: find the CENTER record using the account email
        if (!centerRecord && centerUser?.email) {
          centerRecord = await CenterModel.findOne({
            email: centerUser.email,
          });
        }

        // Fallback: find the CENTER record using the account username
        if (!centerRecord && centerUser?.username) {
          centerRecord = await CenterModel.findOne({
            centerName: centerUser.username,
          });
        }

        // Support older bookings that may store the CENTER record ID directly
        if (!centerUser) {
          centerRecord = await CenterModel.findById(booking.centerId);
        }

        return {
          ...booking.toObject(),
          centerName:
            centerRecord?.centerName ||
            centerUser?.username ||
            "Unknown Center",
        };
      })
    );

    res.send({
      message: "success",
      bookings: result,
    });
  } catch (error) {
    console.error("Get Customer Bookings Error:", error);
    res.status(500).send({
      message: "Get Bookings Error: " + error.message,
    });
  }
});

// Customer Dashboard - Bookings by Center
app.get("/customer/dashboard-stats/:email", async (req, res) => {
  try {
    const bookings = await BookingModel.find({
      customerEmail: {
        $regex: `^${req.params.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i",
      },
    }).populate({
      path: "centerId",
      model: "USER",
      select: "username centerId",
      populate: {
        path: "centerId",
        model: "CENTER",
        select: "centerName",
      },
    });

    for (const booking of bookings) {
      const centerUser = booking.centerId;

      if (centerUser?.centerId) {
        const center = await CenterModel.findById(centerUser.centerId);

        booking.$locals.centerName = center?.centerName || centerUser.username;
      }
    }

    res.send({
      message: "success",
      bookings: bookings.map((booking) => ({
        ...booking.toObject(),
        centerName: booking.centerId?.centerId?.centerName || booking.centerId?.username || "Unknown Center",
      })),
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});


// Center asks the customer for permission (edit or cancel)
// (the center pages no longer use this: permission is taken by phone outside the website)
app.put("/bookings/:id/request-change", async (req, res) => {
  try {
    const { type } = req.body;
    if (!["edit", "cancel"].includes(type)) {
      return res.send({ message: "Invalid request type" });
    }
    const booking = await BookingModel.findByIdAndUpdate(
      req.params.id,
      { changeType: type, changeStatus: "pending" },
      { new: true }
    );
    if (!booking) return res.send({ message: "Booking not found" });
    res.send({ message: "success", booking });
  } catch (error) {
    res.send({ message: "Request Error: " + error.message });
  }
});

// Customer answers the request (approved: true / false)
app.put("/bookings/:id/respond", async (req, res) => {
  try {
    const { approved } = req.body;
    const booking = await BookingModel.findById(req.params.id);
    if (!booking) return res.send({ message: "Booking not found" });
    if (booking.changeStatus !== "pending") {
      return res.send({ message: "No pending request" });
    }
    booking.changeStatus = approved ? "approved" : "rejected";
    await booking.save();
    res.send({ message: "success", booking });
  } catch (error) {
    res.send({ message: "Respond Error: " + error.message });
  }
});

// Center changes a booking's date and, when supplied, its time slot.
// The customer's permission is taken by phone (outside the website),
// so the server only checks that the booking belongs to the center that asks.
app.put("/bookings/:id/date", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.send({ message: "Booking not found" });
    }

    const booking = await BookingModel.findById(req.params.id);
    if (!booking) return res.send({ message: "Booking not found" });

    if (!req.body.centerId || String(booking.centerId) !== String(req.body.centerId)) {
      return res.send({ message: "This booking does not belong to your center" });
    }

    // Validate the new date.
    const newDate = req.body.date;
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(newDate || "")) {
      return res.send({ message: "Invalid date" });
    }

    const parsedDate = new Date(newDate + "T00:00:00Z");
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== newDate) {
      return res.send({ message: "Invalid date" });
    }

    const today = new Date().toISOString().slice(0, 10);
    if (newDate < today) return res.send({ message: "Invalid date" });

    let newSlot = null;
    let newSlotStart = booking.slotStart;
    let newSlotEnd = booking.slotEnd;

    if (booking.treatmentId) {
      const treatment = await TreatmentModel.findById(booking.treatmentId);

      if (!treatment) {
        return res.send({ message: "Treatment not found" });
      }

      if (String(treatment.centerId) !== String(booking.centerId)) {
        return res.send({ message: "This booking does not belong to your center" });
      }

      const weekday = parsedDate.getUTCDay();
      if (!(treatment.workDays || []).map(Number).includes(weekday)) {
        return res.send({ message: "The center is closed on this day" });
      }

      // A treatment booking must select one of the treatment's current slots.
      // If an older client sends no slotStart, retain the existing slot.
      const requestedSlotStart = req.body.slotStart || booking.slotStart;
      if (!requestedSlotStart) {
        return res.send({ message: "Please select an available time slot" });
      }

      newSlot = (treatment.slots || []).find((slot) => slot.start === requestedSlotStart);
      if (!newSlot) {
        return res.send({ message: "This time slot is no longer available" });
      }

      newSlotStart = newSlot.start;
      newSlotEnd = newSlot.end;

      // A slot occupied by another non-cancelled booking cannot be selected.
      const slotConflict = await BookingModel.findOne({
        _id: { $ne: booking._id },
        treatmentId: treatment._id,
        date: newDate,
        slotStart: newSlot.start,
        status: { $ne: "cancelled" },
      }).select("_id");

      if (slotConflict) {
        return res.send({ message: "This time slot is already booked" });
      }
    } else if (req.body.slotStart) {
      // Legacy/test bookings without a treatment do not have a schedule
      // from which the server can validate a replacement slot.
      return res.send({ message: "Cannot change the time for this booking" });
    }

        // The customer cannot have two bookings on the same day (this booking is not counted)
    if (
      booking.customerEmail &&
      (await customerHasBookingOnDate(booking.customerEmail, newDate, booking._id))
    ) {
      return res.send({ message: SAME_DAY_MESSAGE_CENTER });
    }

    // Update date and all slot details together.
    booking.date = newDate;

    if (newSlot) {
      booking.time = newSlot.start;
      booking.slotStart = newSlot.start;
      booking.slotEnd = newSlot.end;
      booking.doctor = newSlot.doctor;
      booking.doctorId = newSlot.doctorId || undefined;
    }

    booking.changeType = "";
    booking.changeStatus = "none";

    try {
      await booking.save();
    } catch (e) {
      if (e.code === 11000) {
        return res.send({ message: "This time slot is already booked on that date" });
      }
      throw e;
    }

    res.send({ message: "success", booking });
  } catch (error) {
    console.error("Update Booking Date/Time Error:", error);
    res.send({ message: "Update Date Error: " + error.message });
  }
});

// Center cancels (deletes) a booking: /bookings/:id?centerId=...
// The customer's permission is taken by phone (outside the website).
app.delete("/bookings/:id", async (req, res) => {
  try {
    const booking = await BookingModel.findById(req.params.id);
    if (!booking) return res.send({ message: "Booking not found" });

    if (!req.query.centerId || String(booking.centerId) !== String(req.query.centerId)) {
      return res.send({ message: "This booking does not belong to your center" });
    }

    await BookingModel.findByIdAndDelete(req.params.id);
    res.send({ message: "success" });
  } catch (error) {
    res.send({ message: "Cancel Error: " + error.message });
  }
});


// ================= Feedback =================
const FeedbackSchema = new mongoose.Schema(
  {
    rate: { type: String, required: true },
    comment: { type: String, required: true },
    appId: String,

    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BOOKING",
    },
    centerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "USER",
    },
    customerName: String,
    customerEmail: String,
    treatmentName: String,

    // ids of the customers who liked / disliked this review
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "USER" }],
    dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "USER" }],
  },
  { timestamps: true }
);

FeedbackSchema.index(
  { bookingId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bookingId: { $type: "objectId" },
    },
  }
);

const FeedbackModel = mongoose.model(
  "FEEDBACK",
  FeedbackSchema,
  "FEEDBACK"
);



// Customer submits feedback
app.post("/feedback", async (req, res) => {
  try {
    const { bookingId, customerEmail, rating, comment } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({ message: "Invalid booking" });
    }

    const rate = Number(rating);

    if (!Number.isInteger(rate) || rate < 1 || rate > 5) {
      return res.status(400).json({ message: "Choose a rating from 1 to 5" });
    }

    if (typeof comment !== "string" || !comment.trim()) {
      return res.status(400).json({ message: "Comment is required" });
    }

    const booking = await BookingModel.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (!customerEmail || booking.customerEmail !== customerEmail) {
      return res.status(403).json({
        message: "This booking does not belong to you",
      });
    }

    const existingFeedback = await FeedbackModel.findOne({
      bookingId: booking._id,
    });

    if (existingFeedback) {
      return res.status(409).json({
        message: "already done reviewe",
      });
    }

    const feedback = await FeedbackModel.create({
      bookingId: booking._id,
      centerId: booking.centerId,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail,
      treatmentName: booking.treatmentName,
      rate: String(rate),
      comment: comment.trim(),
    });

    res.status(201).json({ message: "success", feedback });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "already done reviewe",
      });
    }

    console.error("Feedback Error:", error);
    res.status(500).json({ message: "Failed to submit feedback" });
  }
});






app.get("/feedback/center/:centerId", async (req, res) => {
  try {
    const { centerId } = req.params;
    const branchName = req.query.branch;

    if (!mongoose.isValidObjectId(centerId)) {
      return res.status(400).json({ message: "Invalid center ID" });
    }

    if (!branchName) {
      return res.status(400).json({ message: "Branch is required" });
    }

    // Find the CENTER document
    const center = await CenterModel.findById(centerId);

    if (!center) {
      return res.status(404).json({ message: "Center not found" });
    }

    // Find the linked USER account
    const user = await findCenterUser(center);

    if (!user) {
      return res.json({ message: "success", feedbacks: [] });
    }

    // Make sure the branch belongs to this center
    const branchExists = user.locations?.some(
      (location) => location.name === branchName
    );

    if (!branchExists) {
      return res.status(404).json({ message: "Branch not found" });
    }

    // Find treatments belonging to the selected branch
    const treatments = await TreatmentModel.find({
      centerId: user._id,
      location: branchName,
    }).select("_id");

    const treatmentIds = treatments.map((t) => t._id);

    // Find bookings made for those treatments
    const bookings = await BookingModel.find({
      centerId: user._id,
      treatmentId: { $in: treatmentIds },
    }).select("_id");

    const bookingIds = bookings.map((b) => b._id);

    // Get only reviews belonging to those bookings
    const feedbacks = await FeedbackModel.find({
      centerId: user._id,
      bookingId: { $in: bookingIds },
    }).sort({ createdAt: -1 });

    res.json({
      message: "success",
      feedbacks,
    });

  } catch (error) {
    console.error("Error loading center reviews:", error);

    res.status(500).json({
      message: "Failed to load center reviews",
    });
  }
});





// Like / Dislike a review
app.put("/feedback/:id/react", async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, reaction } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid review ID" });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!["like", "dislike", "none"].includes(reaction)) {
      return res.status(400).json({ message: "Invalid reaction" });
    }

    const review = await FeedbackModel.findById(id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    const customer = await UserModel.findById(userId);

    if (!customer || customer.role !== "customer") {
      return res.status(403).json({ message: "Customer not found" });
    }

    // Remove the customer's previous reaction first
    review.likes.pull(userId);
    review.dislikes.pull(userId);

    // Apply the new reaction
    if (reaction === "like") {
      review.likes.addToSet(userId);
    } else if (reaction === "dislike") {
      review.dislikes.addToSet(userId);
    }

    await review.save();

    res.json({
      message: "success",
      likes: review.likes,
      dislikes: review.dislikes,
    });
  } catch (error) {
    console.error("Review reaction error:", error);
    res.status(500).json({
      message: "Failed to save reaction",
    });
  }
});




// ================= Refund =================
const RefundSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "BOOKING", required: true },
    centerId: { type: mongoose.Schema.Types.ObjectId, ref: "USER", required: true },
    treatmentName: String,
    customerName: String,
    customerEmail: { type: String, required: true },
    amount: { type: Number, required: true },
    bookingDate: String,
    bookingTime: String,
    reason: { type: String, required: true },
    status: { type: String, default: "pending" }, // pending | approved | rejected
    decidedAt: Date,
  },
  { timestamps: true }
);

// one refund request per booking
RefundSchema.index({ bookingId: 1 }, { unique: true });

const RefundModel = mongoose.model("REFUND", RefundSchema, "REFUND");

// ================= Notification (for customers) =================
const NotificationSchema = new mongoose.Schema(
  {
    customerEmail: { type: String, required: true },
    type: { type: String, default: "refund" },
    text: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const NotificationModel = mongoose.model("NOTIFICATION", NotificationSchema, "NOTIFICATION");

// Customer submits a refund request
app.post("/refunds", async (req, res) => {
  try {
    const { bookingId, customerEmail, reason } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) return res.send({ message: "Invalid booking" });
    if (!reason || !reason.trim()) return res.send({ message: "Reason is required" });

    const booking = await BookingModel.findById(bookingId);
    if (!booking) return res.send({ message: "Booking not found" });

    // the booking must belong to the customer who is asking
    if (!customerEmail || booking.customerEmail !== customerEmail) {
      return res.send({ message: "This booking does not belong to you" });
    }

    // amount, center and booking details come from the booking itself
    const refund = await RefundModel.create({
      bookingId: booking._id,
      centerId: booking.centerId,
      treatmentName: booking.treatmentName,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail,
      amount: booking.price,
      bookingDate: booking.date,
      bookingTime: booking.time,
      reason: reason.trim(),
    });

    res.send({ message: "success", refund });
  } catch (error) {
    if (error.code === 11000) {
      return res.send({ message: "A refund request already exists for this booking" });
    }
    res.send({ message: "Refund Error: " + error.message });
  }
});

// Refund requests of one center
app.get("/refunds/center/:centerId", async (req, res) => {
  try {
    const refunds = await RefundModel.find({ centerId: req.params.centerId })
      .sort({ createdAt: -1 });
    res.send({ message: "success", refunds });
  } catch (error) {
    res.send({ message: "Get Refunds Error: " + error.message });
  }
});

// Refund requests of one customer
// Number of refund requests of a center that still wait for an answer (for the red circle)
app.get("/refunds/center/:centerId/pending-count", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.centerId)) {
      return res.send({ message: "success", count: 0 });
    }
    const count = await RefundModel.countDocuments({
      centerId: req.params.centerId,
      status: "pending",
    });
    res.send({ message: "success", count });
  } catch (error) {
    res.send({ message: "Count Error: " + error.message });
  }
});

app.get("/refunds/customer/:email", async (req, res) => {
  try {
    const refunds = await RefundModel.find({ customerEmail: req.params.email })
      .sort({ createdAt: -1 });
    res.send({ message: "success", refunds });
  } catch (error) {
    res.send({ message: "Get Refunds Error: " + error.message });
  }
});

const escapeHtml = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Email from the center to the booking owner about the refund decision
async function sendRefundEmail(refund, approved, centerName) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const color = approved ? "#4F8577" : "#C75B52";
  const statusText = approved ? "Approved" : "Rejected";

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: refund.customerEmail,
    subject: `HCS - Your refund request was ${statusText.toLowerCase()}`,
    html: `
    <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
      <h2 style="color: ${color};">Refund Request ${statusText}</h2>

      <p>Hello ${escapeHtml(refund.customerName)},</p>
      <p>
        <strong>${escapeHtml(centerName)}</strong> has
        ${approved ? "approved" : "rejected"} your refund request.
      </p>

      <div style="display: inline-block; text-align: left; border: 1px solid #ddd;
                  border-radius: 8px; padding: 14px 22px; margin: 10px 0;">
        <p style="margin: 4px 0;"><strong>Treatment:</strong> ${escapeHtml(refund.treatmentName)}</p>
        <p style="margin: 4px 0;"><strong>Appointment:</strong> ${escapeHtml(refund.bookingDate)} ${escapeHtml(refund.bookingTime)}</p>
        <p style="margin: 4px 0;"><strong>Amount:</strong> ${escapeHtml(refund.amount)} OMR</p>
      </div>

      ${approved
        ? "<p>Your appointment was cancelled and the amount will be refunded to you.</p>"
        : "<p>Your appointment remains confirmed.</p>"}

      <p>Best regards,<br>HCS Support Team</p>
    </div>
  `,
  });
}

// Center approves or rejects a refund request
app.put("/refunds/:id/decision", async (req, res) => {
  try {
    const { approved } = req.body;

    const refund = await RefundModel.findById(req.params.id);
    if (!refund) return res.send({ message: "Refund request not found" });
    if (refund.status !== "pending") {
      return res.send({ message: "This request was already answered" });
    }

    refund.status = approved ? "approved" : "rejected";
    refund.decidedAt = new Date();
    await refund.save();

    // approved: the booking is cancelled, so the time slot becomes free again
    if (approved) {
      await BookingModel.findByIdAndUpdate(refund.bookingId, {
        status: "cancelled",
      });
    }

    // notify the customer (in the system)
    await NotificationModel.create({
      customerEmail: refund.customerEmail,
      type: "refund",
      text: approved
        ? `Your refund request for ${refund.treatmentName} (${refund.amount} OMR) was approved.`
        : `Your refund request for ${refund.treatmentName} (${refund.amount} OMR) was rejected.`,
    });

    // notify the customer (by email). A mail problem must not undo the decision.
    try {
      const centerUser = await UserModel.findById(refund.centerId).select("username");
      await sendRefundEmail(refund, approved, centerUser?.username || "The center");
    } catch (mailError) {
      console.error("Refund Email Error:", mailError.message);
    }

    res.send({ message: "success", refund });
  } catch (error) {
    res.send({ message: "Decision Error: " + error.message });
  }
});

// Notifications of one customer
app.get("/notifications/customer/:email", async (req, res) => {
  try {
    const notifications = await NotificationModel.find({
      customerEmail: req.params.email,
    }).sort({ createdAt: -1 });
    res.send({ message: "success", notifications });
  } catch (error) {
    res.send({ message: "Get Notifications Error: " + error.message });
  }
});

// Mark a notification as read
app.put("/notifications/:id/read", async (req, res) => {
  try {
    await NotificationModel.findByIdAndUpdate(req.params.id, { isRead: true });
    res.send({ message: "success" });
  } catch (error) {
    res.send({ message: "Read Error: " + error.message });
  }
});

// ================= Admin monthly stats =================

// Get monthly registered centers
app.get("/admin/centers/monthly", async (req, res) => {
  try {
    const centers = await CenterModel.aggregate([
      {
        $group: {
          _id: {
            $cond: [
              { $eq: [{ $type: "$createdAt" }, "date"] },
              { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              "Unknown Date"
            ]
          },
          total: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json(centers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get monthly registered customers
app.get("/admin/customers/monthly", async (req, res) => {
  try {
    const customers = await UserModel.aggregate([
      { $match: { role: "customer" } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: [{ $type: "$createdAt" }, "date"] },
              {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$createdAt"
                }
              },
              "Unknown Date"
            ]
          },
          total: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ================= Admin Profile =================

// Get Admin Profile
app.get("/admin/profile/:id", async (req, res) => {
  try {
    const admin = await UserModel.findOne({
      _id: req.params.id,
      role: "admin",
    }).select("username email");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    res.json({ message: "success", admin });
  } catch (error) {
    res.status(500).json({ message: "Failed to load admin profile" });
  }
});

// Update Admin Password
app.put("/admin/profile/:id", async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "All password fields are required",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New passwords do not match",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters",
      });
    }

    const admin = await UserModel.findOne({
      _id: req.params.id,
      role: "admin",
    });

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      admin.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();

    res.json({ message: "success" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update admin password",
    });
  }
});


// ================= Customer Profile =================

// View Customer Profile
app.get("/customer/profile/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await UserModel.findOne({
      _id: req.params.id,
      role: "customer",
    }).select("username email phone");

    if (!user) {
      return res.status(404).json({ message: "Customer not found" });
    }

    res.json({ message: "success", user });
  } catch (error) {
    res.status(500).json({ message: "Failed to load profile" });
  }
});

// Update Customer Profile
app.put("/customer/profile/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await UserModel.findOne({
      _id: req.params.id,
      role: "customer",
    });

    if (!user) {
      return res.status(404).json({ message: "Customer not found" });
    }

    const { phone, currentPassword, newPassword } = req.body;

    if (typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          message: "Current password is required",
        });
      }

      const isMatch = await bcrypt.compare(
        currentPassword,
        user.password
      );

      if (!isMatch) {
        return res.status(400).json({
          message: "Current password is incorrect",
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          message: "New password must be at least 8 characters",
        });
      }

      user.password = await bcrypt.hash(newPassword, 10);
    }

    user.phone = phone.trim();
    await user.save();

    res.json({
      message: "success",
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// ================= Customer: centers and treatments =================

// A CENTER record (managed by the admin) and the center's login account (USER)
// are linked by the saved centerId first, then by email, then by name (older records).
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function findCenterUser(center) {
  const fields = "username email phone image description locations isBlocked";

  // 1) the account that is linked directly to this CENTER record
  const byLink = await UserModel.findOne({
    role: "center",
    centerId: center._id,
  }).select(fields);
  if (byLink) return byLink;

  // 2) by email
  if (center.email && center.email.trim()) {
    const byEmail = await UserModel.findOne({
      role: "center",
      email: new RegExp(`^${escapeRegex(center.email.trim())}$`, "i"),
    }).select(fields);
    if (byEmail) return byEmail;
  }

  // 3) by name
  if (center.centerName && center.centerName.trim()) {
    return UserModel.findOne({
      role: "center",
      username: new RegExp(`^${escapeRegex(center.centerName.trim())}$`, "i"),
    }).select(fields);
  }

  return null;
}

// Merge the CENTER record with the profile the center edited (image, phone, locations...)
function mergeCenter(center, user) {
  const c = center.toObject();
  if (!user) return { ...c, locations: [] };

  const locations = (user.locations || []).map((l) => ({
    name: l.name,
    mapUrl: l.mapUrl,
  }));

  return {
    ...c,
    email: user.email || c.email,
    phone: user.phone || c.phone,
    image: user.image || c.image,
    description: user.description || "",
    locations,
    // text version for pages that show one line
    location: locations.length ? locations.map((l) => l.name).join(", ") : c.location,
  };
}

// Get registered centers for customers (with rating + bookings count)
app.get("/customer/centers", async (req, res) => {
  try {
    const centers = await CenterModel.find({});

    // bookings per center account (cancelled bookings are not counted)
    const bookingStats = await BookingModel.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: "$centerId", total: { $sum: 1 } } },
    ]);

    // average of the reviews per center account
    const ratingStats = await FeedbackModel.aggregate([
      {
        $group: {
          _id: "$centerId",
          avg: { $avg: { $toDouble: "$rate" } },
          count: { $sum: 1 },
        },
      },
    ]);

    const bookingMap = new Map(bookingStats.map((b) => [String(b._id), b.total]));
    const ratingMap = new Map(ratingStats.map((r) => [String(r._id), r]));

    const result = await Promise.all(
      centers.map(async (c) => {
        const user = await findCenterUser(c);
        const key = user ? String(user._id) : "";
        const rating = ratingMap.get(key);

        return {
          ...mergeCenter(c, user),
          bookingsCount: bookingMap.get(key) || 0,
          avgRating: rating ? Math.round(rating.avg * 10) / 10 : 0,
          reviewsCount: rating ? rating.count : 0,
        };
      })
    );

    res.json({ message: "success", centers: result });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load centers",
    });
  }
});


// Get treatments for a selected center (only treatments that can be booked)
app.get("/customer/centers/:centerId/treatments", async (req, res) => {
  try {
    const { centerId } = req.params;

    if (!mongoose.isValidObjectId(centerId)) {
      return res.status(400).json({ message: "Invalid center ID" });
    }

    const center = await CenterModel.findById(centerId);

    if (!center) {
      return res.status(404).json({ message: "Center not found" });
    }

    const user = await findCenterUser(center);

    // treatments are saved with the center's USER _id
    const treatments = user
      ? await TreatmentModel.find({
        centerId: user._id,
        "slots.0": { $exists: true },
      }).sort({ createdAt: -1 })
      : [];

    res.json({
      message: "success",
      center: mergeCenter(center, user),
      treatments,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load center treatments",
    });
  }
});

// ================= AI Chatbot (Gemini) =================
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// The rules of the website. When the logic of the website changes, update this text only.
const SITE_RULES = `
HCS (Holistic Centers) is a website in Oman (Muscat) for booking traditional / holistic medicine treatments.
There are 3 roles: customer, center, admin. All prices are in OMR.

REGISTRATION AND LOGIN
- A customer registers with username, email, phone and password. An email is sent with "Yes, Confirm" / "No, Reject" links (valid 24 hours). The customer cannot log in before confirming the email.
- Forgot password: from the login page enter your email, a 6-digit code is sent by email (valid 15 minutes), then set a new password.
- Centers join the platform by sending a "Request to Join" (center name, email, phone, CR number) to HCS support. A center can be blocked by the admin and a blocked center cannot log in.

BOOKING
- The customer chooses a center, then a treatment, then an available date and time slot. Every slot has its own doctor.
- A booking is not possible on a past date, on a day the treatment is closed (each treatment has its own working days, Friday is usually off), on a slot that is already booked, or at a time that overlaps another booking of the same customer.
- The customer can change the date and time slot of their own booking from the booking history (same checks apply). The center can also change the date or cancel a booking after getting the customer's permission by phone.
- There is no feature to move a booking to another center.

REFUND
- From the booking history the customer sends a refund request with a reason. Only one refund request is allowed per booking.
- The center approves or rejects it. If approved: the booking is cancelled, the time slot becomes free again, the customer gets a notification in the system and an email, and the booking amount is refunded. If rejected: the booking stays confirmed and the customer is notified.

REVIEWS
- After a booking the customer can leave a rating from 1 to 5 with a comment. Only one review per booking.

PROFILE
- A customer can edit the phone number and the password (current password is required, the new password must be at least 8 characters). Username and email cannot be edited.

CONTACT
- A customer can send messages to the admin from the contact page.
`;

let knowledgeCache = { text: "", at: 0 };

// Live data from the database (centers, treatments, doctors). Refreshed every 30 seconds.
async function buildLiveKnowledge() {
  if (knowledgeCache.text && Date.now() - knowledgeCache.at < 30000) return knowledgeCache.text;

  const lines = [];

  const master = await TreatmentModel.find({ isMaster: true }).select("name").lean();
  lines.push("TREATMENT TYPES OFFERED ON THE PLATFORM: " + (master.map((m) => m.name).join(", ") || "none"));

  const centers = await CenterModel.find({}).select("centerName phone email").lean();

  for (const center of centers) {
    const user = await findCenterUser(center);
    if (!user || user.isBlocked) continue;

    const treatments = await TreatmentModel.find({
      centerId: user._id,
      "slots.0": { $exists: true },
    }).select("-image").lean(); // the image is huge text: never send it

    const doctors = await DoctorModel.find({
      centerId: user._id,
      isActive: { $ne: false },
    }).lean();

    const branches = (user.locations || []).map((l) => l.name).join(", ") || "not set";
    const docMap = new Map((user.locations || []).map((l) => [String(l._id), l.name]));

    lines.push(`\nCENTER: ${center.centerName} | phone: ${user.phone || center.phone || "-"} | branches: ${branches}`);
    if (user.description) lines.push(`About: ${String(user.description).slice(0, 300)}`);

    lines.push(
      "Doctors: " +
      (doctors.map((d) => `${d.name} (${d.specialty || "-"}${d.locationId ? ", " + (docMap.get(String(d.locationId)) || "") : ""})`).join("; ") || "none")
    );

    for (const t of treatments) {
      const days = (t.workDays || []).map((d) => DAY_NAMES[d]).join(", ");
      const slots = [...(t.slots || [])]
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((s) => `${s.start}-${s.end} (${s.doctor})`)
        .join(", ");
      lines.push(
        `- Treatment: ${t.name} | category: ${t.category || "-"} | price: ${t.price} OMR | duration: ${t.duration} min | location: ${t.location || "-"} | open days: ${days}`
      );
      if (t.description) lines.push(`  Description: ${String(t.description).slice(0, 250)}`);
      lines.push(`  Daily slots: ${slots}`);
    }
  }

  knowledgeCache = { text: lines.join("\n"), at: Date.now() };
  return knowledgeCache.text;
}

// The bookings of the customer who is chatting (so the bot can answer "when is my appointment?")
async function customerBookingsText(email) {
  if (typeof email !== "string" || !email.trim()) return "";
  const bookings = await BookingModel.find({ customerEmail: email.trim() })
    .sort({ date: -1 })
    .limit(10)
    .lean();
  if (!bookings.length) return "This customer has no bookings yet.";
  return bookings
    .map((b) => `- ${b.treatmentName} | ${b.date} ${b.slotStart || b.time || ""} | doctor: ${b.doctor || "-"} | ${b.price} OMR | status: ${b.status}`)
    .join("\n");
}

// simple limit so nobody can spam the AI (15 questions per minute per IP)
const chatHits = new Map();
function chatLimited(ip) {
  const now = Date.now();
  const hits = (chatHits.get(ip) || []).filter((t) => now - t < 60000);
  hits.push(now);
  chatHits.set(ip, hits);
  return hits.length > 15;
}

app.post("/chatbot", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
      return res.send({ message: "Chatbot is not configured" });
    }
    if (chatLimited(req.ip)) return res.send({ message: "Too many questions. Please wait a minute." });

    const { messages, customerEmail } = req.body;
    if (!Array.isArray(messages) || messages.length === 0) return res.send({ message: "Invalid message" });

    // last 12 messages only, each one limited in length
    const history = messages
      .slice(-12)
      .map((m) => ({
        role: m?.role === "assistant" ? "assistant" : "user",
        content: String(m?.content ?? "").slice(0, 1000).trim(),
      }))
      .filter((m) => m.content);

    while (history.length && history[0].role !== "user") history.shift();
    if (!history.length || history[history.length - 1].role !== "user") {
      return res.send({ message: "Invalid message" });
    }

    const live = await buildLiveKnowledge();
    const mine = await customerBookingsText(customerEmail);

    const system = `You are the assistant of the HCS website. Today is ${new Date().toISOString().slice(0, 10)}.

Rules for answering:
- Reply in the same language as the customer (Arabic or English). Be short, clear and friendly.
- Answer only questions about the HCS website: how it works, centers, treatments, prices, doctors, available times, bookings, refunds, profile. For anything else, politely say you can only help with HCS.
- Use ONLY the information below. Never invent prices, times, centers, policies or features. If the information is not below (for example how payment works), say you are not sure and suggest contacting the admin from the contact page.
- You cannot book, cancel or refund for the customer. Explain the steps they can do on the website.
- Never give information about other customers.
- If asked who you are, say you are the HCS assistant (an AI assistant).

=== HOW THE WEBSITE WORKS ===
${SITE_RULES}

=== CURRENT DATA FROM THE WEBSITE (live) ===
${live}

=== BOOKINGS OF THE CUSTOMER WHO IS CHATTING ===
${mine || "Not logged in."}`;

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: history.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig: { maxOutputTokens: 1000 },
        }),
      }
    );

    const data = await r.json();
    if (!r.ok) {
      console.error("Chatbot API Error:", JSON.stringify(data));
      return res.send({ message: "Chatbot is not available now" });
    }

    const reply = (data.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join("\n")
      .trim();

    if (!reply) {
      console.error("Chatbot empty reply:", JSON.stringify(data));
      return res.send({ message: "Chatbot is not available now" });
    }

    res.send({ message: "success", reply });
  } catch (error) {
    console.error("Chatbot Error:", error);
    res.send({ message: "Chatbot Error: " + error.message });
  }
});

// Error handler: always answer with JSON (a request that is too big gets a clear message)
app.use((err, req, res, next) => {
  if (err && err.type === "entity.too.large") {
    return res.send({ message: "Image is too large" });
  }
  console.error(err);
  res.status(500).send({ message: "Server Error" });
});

app.listen(3002, () => {
  console.log("Server Connected...");
});