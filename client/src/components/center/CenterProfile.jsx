import React, { useState, useEffect, useRef } from "react";
import "./Center.css";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import CenterShell from "./CenterShell";
import ImagePicker from "./ImagePicker";
import LocationMapPicker from "./LocationMapPicker";
import Toast from "./Toast";
import { useLang } from "./centerLang";
import { Req, FieldError, scrollToFirstError } from "./formHelpers";

const API = "http://localhost:3002";

const emptyLocation = () => ({ _id: "", name: "", coordinates: "", mapUrl: "" });

const coordinatesFromMapUrl = (url) => {
  if (!url) return "";
  const text = String(url);
  const match = text.match(/(?:@|[?&](?:q|query|ll)=)(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i);
  return match ? `${Number(match[1]).toFixed(6)}, ${Number(match[2]).toFixed(6)}` : "";
};

const mapUrlFromCoordinates = (coordinates) => {
  const match = String(coordinates || "").match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
  return match ? `https://www.google.com/maps?q=${Number(match[1])},${Number(match[2])}` : "";
};

// rows without any text are ignored
const cleanLocations = (list) =>
  (list || [])
    .map((l) => ({
      _id: l._id || "",
      name: (l.name || "").replace(/\s+/g, " ").trim(),
      coordinates: (l.coordinates || coordinatesFromMapUrl(l.mapUrl) || "").trim(),
      mapUrl: mapUrlFromCoordinates(l.coordinates || coordinatesFromMapUrl(l.mapUrl)),
    }))
    .filter((l) => l.name || l.coordinates);

// phone number: 8 digits, numbers only, starts with 9 or 7
const phoneFormatProblem = (value) => {
  if (!/^\d{8}$/.test(value) || !/^[79]/.test(value)) {
    return "The number is incorrect";
  }
  return "";
};

const locationsProblem = (rows) => {
  if (rows.some((l) => !l.name || !l.coordinates)) return "locIncomplete";
  const names = rows.map((l) => l.name.toLowerCase());
  if (new Set(names).size !== names.length) return "locDuplicate";
  const points = rows.map((l) => l.coordinates.replace(/\s/g, ""));
  if (new Set(points).size !== points.length) return "locDuplicateCoordinates";
  return "";
};

// reads a dropped picture and shrinks it so the biggest side is at most maxSide
const MAX_DROP_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const resizeImageFile = (file, maxSide = 500) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("bad image"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        // white background so transparent pictures do not turn black
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export default function CenterProfile() {
  const navigate = useNavigate();
  const { t, ts, lang } = useLang();

  const user = JSON.parse(localStorage.getItem("user"));

  // Name, email and CR number are fixed: the center cannot change them.
  // Everything else is loaded from the server, so an old copy can never overwrite the saved data.
  const [center, setCenter] = useState({
    username: user?.username || "",
    email: user?.email || "",
    phone: "",
    cr: "",
    image: "",
    description: "",
  });
  const [locations, setLocations] = useState([emptyLocation()]);

  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [locError, setLocError] = useState(""); // translation key
  const [toast, setToast] = useState({ text: "", type: "success" });
  const [dragOver, setDragOver] = useState(false);

  // what is saved in the database right now
  const savedData = useRef({ phone: "", image: "", description: "", locations: [] });

  const applyServerData = (c) => {
    const data = {
      phone: c.phone || "",
      image: c.image || "",
      description: c.description || "",
      locations: (c.locations || []).map((l) => ({
        _id: String(l._id),
        name: l.name,
        coordinates: l.coordinates || coordinatesFromMapUrl(l.mapUrl),
        mapUrl: l.mapUrl || mapUrlFromCoordinates(l.coordinates),
      })),
    };
    savedData.current = data;

    setCenter((prev) => ({
      ...prev,
      // the CR number is entered by the admin when the center is registered
      cr: c.crNumber || "",
      username: c.username || prev.username,
      email: c.email || prev.email,
      phone: data.phone,
      image: data.image,
      description: data.description,
    }));
    setLocations(data.locations.length > 0 ? data.locations : [emptyLocation()]);
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const loadCenter = async () => {
      try {
        const res = await fetch(`${API}/center/${user._id}`);
        const result = await res.json();
        if (result.message === "success") {
          applyServerData(result.center);
          setLoaded(true);
        } else {
          setLoadError(true);
        }
      } catch (error) {
        setLoadError(true);
      }
    };

    loadCenter();
  }, []);

  const handleChange = (e) => {
    setCenter({ ...center, [e.target.name]: e.target.value });
  };

  // an empty phone is always a problem; the format is only checked when the number was changed
  const phoneKey = (value) => {
    if (!value) return "The number is incorrect.";
    if (value !== savedData.current.phone) return phoneFormatProblem(value);
    return "";
  };

  // only numbers are accepted, at most 8 digits
  const handlePhoneChange = (e) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    setCenter({ ...center, phone: digits });

    if (/\D/.test(raw)) setPhoneError("The number is incorrect.");
    else if (digits && digits !== savedData.current.phone && !/^[79]/.test(digits)) {
      setPhoneError("The number is incorrect.");
    } else setPhoneError("");
  };

  const handlePhoneBlur = () => setPhoneError(phoneKey(center.phone));

  // ---- drag and drop for the center picture ----
  const handleDragOver = (e) => {
    e.preventDefault();
    if (loaded && !dragOver) setDragOver(true);
  };

  const handleDragLeave = (e) => {
    // ignore leave events that come from moving over a child element
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    if (!loaded) return;

    const ar = lang === "ar";
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setToast({
        text: ar ? "الملف لازم يكون صورة" : "The file must be an image",
        type: "error",
      });
      return;
    }
    if (file.size > MAX_DROP_FILE_SIZE) {
      setToast({
        text: ar ? "حجم الصورة كبير (الحد 10MB)" : "The image is too large (max 10MB)",
        type: "error",
      });
      return;
    }

    try {
      const dataUrl = await resizeImageFile(file, 500);
      setCenter((prev) => ({ ...prev, image: dataUrl }));
    } catch (error) {
      setToast({
        text: ar ? "ما قدرنا نقرا الصورة" : "Could not read the image",
        type: "error",
      });
    }
  };

  const handleLocationChange = (index, field, value) => {
    setLocations(locations.map((l, i) => {
      if (i !== index) return l;
      const next = { ...l, [field]: value };
      if (field === "coordinates") next.mapUrl = mapUrlFromCoordinates(value);
      return next;
    }));
    setLocError("");
  };

  const addLocation = () => {
    setLocations([...locations, emptyLocation()]);
  };

  const removeLocation = (index) => {
    setLocError("");
    if (locations.length === 1) {
      setLocations([emptyLocation()]);
      return;
    }
    setLocations(locations.filter((_, i) => i !== index));
  };

  const keepInBrowser = (c) => {
    // the login data is kept in the browser; big pictures are not stored there
    try {
      const image = c.image && !c.image.startsWith("data:") ? c.image : "";
      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          phone: c.phone,
          crNumber: c.crNumber,
          image,
          description: c.description,
          locations: c.locations,
        })
      );
    } catch (error) {
      /* the browser storage is full: the data is still saved on the server */
    }
  };

  const handleSave = async () => {
    if (!loaded || saving) return;

    const pKey = phoneKey(center.phone);
    const rows = cleanLocations(locations);
    const lKey = locationsProblem(rows);
    setPhoneError(pKey);
    setLocError(lKey);
    if (pKey || lKey) {
      if (pKey) setToast({ text: "The number is incorrect.", type: "error" });
      else if (lKey) setToast({ text: t(lKey), type: "error" });
      scrollToFirstError();
      return;
    }

    // send only what really changed: everything else stays exactly as it is saved
    const saved = savedData.current;
    const body = {};
    if (center.phone !== saved.phone) body.phone = center.phone;
    if (center.image !== saved.image) body.image = center.image;
    if (center.description !== saved.description) body.description = center.description;
    if (JSON.stringify(rows) !== JSON.stringify(cleanLocations(saved.locations))) body.locations = rows;

    if (Object.keys(body).length === 0) {
      setToast({ text: t("nothingToSave"), type: "info" });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API}/center/${user._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await res.json();

      if (result.message === "success") {
        applyServerData(result.center);
        keepInBrowser(result.center);
        setToast({ text: "Saved successfully", type: "success" });
      } else {
        setToast({
          text: result.message === "Invalid phone number"
            ? "The number is incorrect."
            : ts(result.message),
          type: "error",
        });
      }
    } catch (error) {
      setToast({ text: t("serverError"), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const canSave = loaded && !saving;
  const isAr = lang === "ar";
  const lockedStyle = { background: "#f5f5f5", cursor: "not-allowed", color: "#555" };

  return (
    <CenterShell active="profile">
      <Toast
        text={toast.text}
        type={toast.type}
        onClose={() => setToast({ text: "", type: toast.type })}
      />

      <img
        src={center.image || logoImg}
        alt="Center Profile"
        className="profile-logo"
        style={{
          width: "150px",
          height: "150px",
          borderRadius: "50%",
          objectFit: "cover",
          border: "3px solid #76a37b",
          marginBottom: "10px",
        }}
      />
      <h2 className="title">{t("centerProfile")}</h2>

      <form className="form-box" onSubmit={(e) => e.preventDefault()} noValidate>
        {!loaded && !loadError && (
          <p style={{ color: "#777", margin: "0 0 12px" }}>{t("loading")}</p>
        )}
        {loadError && (
          <p style={{ color: "#c0392b", fontWeight: "bold", margin: "0 0 12px" }}>
            {t("profileLoadError")}
          </p>
        )}

        <div className="form-group">
          <label className="card-label">{t("centerName")}</label>
          <input type="text" className="styled-input" value={center.username} readOnly disabled
            style={lockedStyle} />
        </div>

        <div className="form-group">
          <label className="card-label">{t("email")}</label>
          <input type="email" className="styled-input" value={center.email} readOnly disabled
            style={lockedStyle} />
        </div>

        {/* The CR number is entered by the admin: the center can only see it */}
        <div className="form-group">
          <label className="card-label">{isAr ? "رقم السجل التجاري (CR)" : "CR Number"}</label>
          <input
            type="text"
            className="styled-input"
            value={center.cr}
            readOnly
            disabled
            placeholder={isAr ? "لم يسجّله الأدمن بعد" : "Not set by the admin yet"}
            style={lockedStyle}
          />
        </div>

        <div className="form-group">
          <label className="card-label">{t("phone")}<Req /></label>
          <input
            type="text"
            name="phone"
            className="styled-input"
            inputMode="numeric"
            maxLength={8}
            value={center.phone}
            onChange={handlePhoneChange}
            onBlur={handlePhoneBlur}
            placeholder="91234567"
            disabled={!loaded}
            style={phoneError ? { border: "1px solid #c0392b" } : undefined}
          />
          <FieldError text={phoneError} />
        </div>

        <div className="form-group">
          <label className="card-label">{t("centerImage")}</label>
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              border: `2px dashed ${dragOver ? "#76a37b" : "#ccc"}`,
              background: dragOver ? "rgba(118, 163, 123, 0.12)" : "transparent",
              borderRadius: "10px",
              padding: "12px",
              transition: "all 0.15s ease",
            }}
          >
            <ImagePicker
              value={center.image}
              onChange={(img) => setCenter((prev) => ({ ...prev, image: img }))}
              maxSide={500}
              round
            />
            <p
              style={{
                fontSize: "12px",
                color: dragOver ? "#4f7a54" : "#777",
                margin: "8px 0 0",
                textAlign: "center",
              }}
            >
              {dragOver
                ? (isAr ? "أفلت الصورة هنا" : "Drop the image here")
                : (isAr ? "أو اسحب صورة من جهازك وأفلتها هنا" : "Or drag an image from your device and drop it here")}
            </p>
          </div>
        </div>

        <div className="form-group">
          <label className="card-label">{t("locations")}</label>
          <p style={{ fontSize: "12px", color: "#777", margin: "0 0 8px" }}>{t("locationsHint")}</p>

          {locations.map((loc, index) => (
            <div
              key={loc._id || `new-${index}`}
              style={{
                border: "1px solid #ddd",
                borderRadius: "10px",
                padding: "12px",
                marginBottom: "10px",
              }}
            >
              <input
                type="text"
                className="styled-input"
                placeholder={t("locationNamePh")}
                value={loc.name}
                onChange={(e) => handleLocationChange(index, "name", e.target.value)}
                disabled={!loaded}
                style={{ marginBottom: "8px" }}
              />
              <LocationMapPicker
                value={loc.coordinates}
                image={center.image || logoImg}
                onChange={(coordinates) => handleLocationChange(index, "coordinates", coordinates)}
                t={t}
                disabled={!loaded}
              />
              <button
                type="button"
                onClick={() => removeLocation(index)}
                style={{
                  marginTop: "8px",
                  background: "none",
                  border: "none",
                  color: "#c0392b",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                {t("remove")}
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={addLocation}
            disabled={!loaded}
            style={{
              width: "100%",
              padding: "10px",
              border: "2px dashed #76a37b",
              background: "transparent",
              color: "#76a37b",
              borderRadius: "10px",
              fontWeight: "bold",
              cursor: "pointer",
            }}
          >
            {t("addLocation")}
          </button>
          <FieldError text={locError ? t(locError) : ""} />
        </div>

        <div className="form-group">
          <label className="card-label">{t("description")}</label>
          <textarea name="description" className="styled-input" rows="3" value={center.description}
            onChange={handleChange} placeholder={t("aboutPh")} disabled={!loaded}></textarea>
        </div>

        <div className="form-actions" style={{ marginTop: "20px" }}>
          <button
            type="button"
            className="save-btn"
            style={{ width: "100%", opacity: canSave ? 1 : 0.5 }}
            disabled={!canSave}
            onClick={handleSave}
          >
            {t("saveChanges")}
          </button>
        </div>
      </form>
    </CenterShell>
  );
}