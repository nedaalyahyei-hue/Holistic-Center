import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import CustomerLayout from "./CustomerLayout";
import "./Customer.css";
import { useLang } from "./customerLang";

const MUSCAT_CENTER = [23.588, 58.3829];

// texts of this page (the same en / ar idea as customerLang)
const TX = {
  en: {
    locating: "Finding your location...",
    locGps: "Centers are sorted by distance from your current location.",
    locGpsAcc: "Centers are sorted by distance from your location (accuracy about {a}). If it is not right, set it manually.",
    locGpsWeak: "Your device gave a rough location (accuracy about {a}). This is common on laptops. Set your location manually for better results.",
    locIp: "Approximate location (based on your internet connection). Set your location manually for better results.",
    locFailed: "We could not detect your location. Set it manually on the map to see the nearest centers.",
    locManual: "Using the location you selected on the map.",
    pickHint: "Click on the map to set your location.",
    useMyLocation: "Use my location",
    setOnMap: "Set my location on the map",
    youAreHere: "You are here",
    dragHint: "Drag the dot to correct your location.",
    nearest: "Nearest",
    branch: "Branch",
    away: "{d} away",
    showOnMap: "Show on map",
    directions: "Directions",
    noBranchesOnMap: "No branch locations are available on the map yet.",
    km: "km",
    m: "m",
  },
  ar: {
    locating: "جارٍ تحديد موقعك...",
    locGps: "المراكز مرتبة حسب قربها من موقعك الحالي.",
    locGpsAcc: "المراكز مرتبة حسب قربها من موقعك (الدقة حوالي {a}). إذا الموقع غير صحيح حدّده يدوياً.",
    locGpsWeak: "جهازك أعطى موقعاً تقريبياً (الدقة حوالي {a})، وهذا شائع في اللابتوب. حدّد موقعك يدوياً لنتائج أدق.",
    locIp: "موقع تقريبي (حسب اتصال الإنترنت). حدّد موقعك يدوياً لنتائج أدق.",
    locFailed: "تعذّر تحديد موقعك. حدّده يدوياً على الخريطة لتشوف أقرب المراكز.",
    locManual: "يتم استخدام الموقع الذي حددته على الخريطة.",
    pickHint: "اضغط على الخريطة لتحديد موقعك.",
    useMyLocation: "استخدم موقعي",
    setOnMap: "حدّد موقعي على الخريطة",
    youAreHere: "أنت هنا",
    dragHint: "اسحب النقطة لتصحيح موقعك.",
    nearest: "الأقرب",
    branch: "الفرع",
    away: "يبعد {d}",
    showOnMap: "عرض على الخريطة",
    directions: "الاتجاهات",
    noBranchesOnMap: "لا توجد مواقع فروع على الخريطة حالياً.",
    km: "كم",
    m: "م",
  },
};

// map link saved by the center: https://www.google.com/maps?q=23.588000,58.382900
function pointFromMapUrl(url) {
  const match = String(url || "").match(/[?&]q=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

// distance in km between two points (haversine)
function distanceKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function makeMarkerIcon(image) {
  const safeImage = String(image || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return L.divIcon({
    className: "cc-marker-wrap",
    html: `<div class="cc-marker"><img src="${safeImage}" alt="" /></div><span class="cc-marker-tip"></span>`,
    iconSize: [54, 64],
    iconAnchor: [27, 64],
    popupAnchor: [0, -60],
  });
}

const userIcon = L.divIcon({
  className: "cc-user-wrap",
  html: '<div class="cc-user-dot"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
});

// fits the map to the given points when fitKey changes
function FitToPoints({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

// moves the map to a branch when the customer presses the map button of a card
function FlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16, { duration: 0.8 });
  }, [target, map]);
  return null;
}

// the customer clicks on the map to set his own location
function PickLocation({ active, onPick }) {
  useMapEvents({
    click(event) {
      if (active) onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function CustomerCenters() {
  const { t, ts, lang } = useLang();
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // the customer's position: it stays in the browser and is never sent to the server
  const [userPos, setUserPos] = useState(null); // { lat, lng, accuracy } accuracy in meters
  const [locStatus, setLocStatus] = useState("locating"); // locating | gps | ip | manual | failed
  const [pickMode, setPickMode] = useState(false);
  const [flyTarget, setFlyTarget] = useState(null);

  const mapBoxRef = useRef(null);
  const mounted = useRef(true);
  const watchRef = useRef(null);
  const timerRef = useRef(null);
  const gotFix = useRef(false);
  const manualRef = useRef(false);

  const tx = (key, vars) => {
    const dict = TX[lang] || TX.en;
    let text = dict[key] ?? TX.en[key] ?? key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        text = text.split(`{${k}}`).join(vars[k]);
      });
    }
    return text;
  };

  const formatDistance = (km) => {
    if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} ${tx("m")}`;
    return `${km < 10 ? km.toFixed(1) : Math.round(km)} ${tx("km")}`;
  };

  // link of a center page; the branch is sent so the page opens on that branch
  const centerLink = (centerId, branchName) =>
    `/customer/center-details/${centerId}${
      branchName ? `?branch=${encodeURIComponent(branchName)}` : ""
    }`;

  const stopWatch = useCallback(() => {
    if (watchRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchRef.current);
    }
    watchRef.current = null;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopWatch();
    };
  }, [stopWatch]);

  useEffect(() => {
    fetch("http://localhost:3002/customer/centers")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load centers");
        return res.json();
      })
      .then((data) => {
        if (data.message === "success") {
          setCenters(data.centers);
        } else {
          setError(data.message);
        }
      })
      .catch(() => setError("loadCentersFailed"))
      .finally(() => setLoading(false));
  }, []);

  // 1) the device location with high accuracy (GPS / Wi-Fi), followed for a few seconds
  //    until it is precise
  // 2) if it is refused or fails: an approximate location from the IP address (free service)
  // 3) the customer can always set the location by hand on the map
  const requestLocation = useCallback(() => {
    stopWatch();
    gotFix.current = false;
    manualRef.current = false;
    setPickMode(false);
    setLocStatus("locating");

    const ipFallback = async () => {
      try {
        const res = await fetch("https://ipwho.is/");
        const data = await res.json();
        if (
          data &&
          data.success !== false &&
          Number.isFinite(data.latitude) &&
          Number.isFinite(data.longitude)
        ) {
          if (!mounted.current || manualRef.current) return;
          setUserPos({ lat: data.latitude, lng: data.longitude, accuracy: 3000 });
          setLocStatus("ip");
          return;
        }
      } catch (e) {
        /* the service is not reachable */
      }
      if (!mounted.current || manualRef.current) return;
      setUserPos(null);
      setLocStatus("failed");
    };

    if (!navigator.geolocation) {
      ipFallback();
      return;
    }

    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        if (!mounted.current || manualRef.current) return;
        gotFix.current = true;
        const accuracy = Math.round(pos.coords.accuracy || 0);
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy });
        setLocStatus("gps");
        if (accuracy && accuracy <= 50) stopWatch();
      },
      () => {
        if (gotFix.current) return;
        stopWatch();
        ipFallback();
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );

    // stop following the position after a while (saves the battery)
    timerRef.current = setTimeout(() => {
      stopWatch();
    }, 20000);
  }, [stopWatch]);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  // the customer chose the location himself (click on the map or drag of the blue dot)
  const setManualLocation = (lat, lng) => {
    manualRef.current = true;
    stopWatch();
    setPickMode(false);
    setUserPos({ lat, lng, accuracy: null });
    setLocStatus("manual");
  };

  // every center with its branches that have a map point, and its nearest branch
  const prepared = useMemo(
    () =>
      centers.map((center) => {
        const branches = (center.locations || [])
          .map((l) => {
            const p = pointFromMapUrl(l.mapUrl);
            return p ? { name: l.name, lat: p[0], lng: p[1] } : null;
          })
          .filter(Boolean)
          .map((b) => (userPos ? { ...b, distance: distanceKm(userPos, b) } : b));

        let nearest = null;
        if (userPos) {
          branches.forEach((b) => {
            if (!nearest || b.distance < nearest.distance) nearest = b;
          });
        }
        return { center, branches, nearest };
      }),
    [centers, userPos]
  );

  // nearest center first (centers without a map point go last)
  const sorted = useMemo(() => {
    if (!userPos) return prepared;
    return [...prepared].sort((a, b) => {
      const da = a.nearest ? a.nearest.distance : Infinity;
      const db = b.nearest ? b.nearest.distance : Infinity;
      if (da === db) return 0;
      return da < db ? -1 : 1;
    });
  }, [prepared, userPos]);

  const allBranches = useMemo(
    () =>
      prepared.flatMap(({ center, branches }) =>
        branches.map((b) => ({ ...b, center, key: `${center._id}-${b.name}-${b.lat}-${b.lng}` }))
      ),
    [prepared]
  );

  const icons = useMemo(() => {
    const map = new Map();
    centers.forEach((c) => map.set(c._id, makeMarkerIcon(c.image || "/logo.png")));
    return map;
  }, [centers]);

  // the map shows the customer + the 3 nearest branches, or all the branches without a location
  const focusPoints = useMemo(() => {
    if (userPos) {
      const nearestThree = [...allBranches]
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3)
        .map((b) => [b.lat, b.lng]);
      return [[userPos.lat, userPos.lng], ...nearestThree];
    }
    return allBranches.map((b) => [b.lat, b.lng]);
  }, [allBranches, userPos]);

  const fitKey = `${allBranches.length}|${userPos ? `${userPos.lat.toFixed(3)},${userPos.lng.toFixed(3)}` : "none"}`;

  const showOnMap = (branch) => {
    setFlyTarget({ lat: branch.lat, lng: branch.lng });
    if (mapBoxRef.current) mapBoxRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // the text above the map
  const weakGps = locStatus === "gps" && userPos && userPos.accuracy > 500;
  let statusText;
  if (pickMode) statusText = tx("pickHint");
  else if (locStatus === "locating") statusText = tx("locating");
  else if (locStatus === "gps") {
    if (weakGps) statusText = tx("locGpsWeak", { a: formatDistance(userPos.accuracy / 1000) });
    else if (userPos && userPos.accuracy) statusText = tx("locGpsAcc", { a: formatDistance(userPos.accuracy / 1000) });
    else statusText = tx("locGps");
  } else if (locStatus === "ip") statusText = tx("locIp");
  else if (locStatus === "manual") statusText = tx("locManual");
  else statusText = tx("locFailed");

  const statusWarn = !pickMode && (locStatus === "ip" || locStatus === "failed" || weakGps);

  return (
    <CustomerLayout>
      <style>{`
        .cc-status {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
          width: fit-content;
          max-width: 100%;
          margin: 0 auto 18px;
          padding: 8px 16px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.85);
          border: 1px solid rgba(79, 133, 119, 0.35);
          font-size: 14px;
        }
        .cc-status.cc-status-warn { border-color: #e67e22; }
        .cc-retry {
          border: none;
          border-radius: 8px;
          background: #4f8577;
          color: #fff;
          padding: 6px 12px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .cc-retry:hover { background: #3d6b60; }
        .cc-retry.cc-retry-alt { background: #d6f0de; color: #2f3d32; }
        .cc-retry.cc-retry-alt:hover { background: #b7c9b2; }
        .customer-page.dark .cc-status { background: rgba(32, 36, 33, 0.95); }
        .customer-page.dark .cc-retry { color: #fff; }
        .customer-page.dark .cc-retry.cc-retry-alt { color: #2f3d32; }

        .cc-map-wrap {
          position: relative;
          z-index: 0;
          isolation: isolate;
          width: 745px;
          max-width: 100%;
          height: 380px;
          margin: 0 auto 34px;
          border-radius: 12px;
          overflow: hidden;
          border: 2px solid rgba(255, 255, 255, 0.7);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .cc-map-wrap.cc-picking { border-color: #1a73e8; }
        .cc-map-wrap.cc-picking .leaflet-grab,
        .cc-map-wrap.cc-picking .leaflet-interactive { cursor: crosshair; }
        .cc-map { width: 100%; height: 100%; }
        .cc-map-empty { font-size: 14px; margin: -22px 0 26px; }

        .cc-marker-wrap, .cc-user-wrap { background: transparent; border: none; }
        .cc-marker-wrap { position: relative; }
        .cc-marker {
          width: 54px;
          height: 52px;
          border-radius: 50%;
          border: 3px solid #4f8577;
          background: #fff;
          overflow: hidden;
          box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
        }
        .cc-marker img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .cc-marker-tip {
          position: absolute;
          top: 52px;
          left: 50%;
          margin-left: -8px;
          width: 0;
          height: 0;
          border-left: 8px solid transparent;
          border-right: 8px solid transparent;
          border-top: 12px solid #4f8577;
        }
        .cc-user-dot {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #1a73e8;
          border: 3px solid #fff;
          box-shadow: 0 0 0 0 rgba(26, 115, 232, 0.55), 0 2px 6px rgba(0, 0, 0, 0.4);
          animation: cc-pulse 2s infinite;
          cursor: grab;
        }
        @keyframes cc-pulse {
          70% { box-shadow: 0 0 0 16px rgba(26, 115, 232, 0), 0 2px 6px rgba(0, 0, 0, 0.4); }
          100% { box-shadow: 0 0 0 0 rgba(26, 115, 232, 0), 0 2px 6px rgba(0, 0, 0, 0.4); }
        }
        @media (prefers-reduced-motion: reduce) { .cc-user-dot { animation: none; } }

        .cc-popup { min-width: 150px; text-align: start; line-height: 1.6; }
        .cc-popup strong { display: block; font-size: 15px; }
        .cc-popup-actions { display: flex; gap: 6px; margin-top: 8px; }
        .cc-map-wrap .leaflet-popup-content .cc-popup-btn {
          flex: 1;
          text-align: center;
          padding: 5px 8px;
          border-radius: 8px;
          background: #4f8577;
          color: #fff;
          font-size: 12px;
          font-weight: 600;
          text-decoration: none;
        }
        .cc-map-wrap .leaflet-popup-content .cc-popup-btn.cc-popup-alt {
          background: #d6f0de;
          color: #2f3d32;
        }
        .customer-page.dark .cc-map-wrap .leaflet-popup-content-wrapper * { color: #222; }
        .customer-page.dark .cc-map-wrap .leaflet-popup-content .cc-popup-btn { color: #fff; }
        .customer-page.dark .cc-map-wrap .leaflet-popup-content .cc-popup-btn.cc-popup-alt { color: #2f3d32; }

        .center-card-customer p.cc-card-loc {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .center-card-customer .cc-map-btn {
          right: auto;
          left: 10px;
          padding: 5px 9px;
          font-size: 13px;
          line-height: 1;
        }
        .center-card-customer:hover .cc-map-btn { background: #b7c9b2; }
        .customer-page[dir="rtl"] .center-card-customer .cc-map-btn {
          left: auto;
          right: 10px;
        }
        .cc-nearest-badge {
          position: absolute;
          top: 6px;
          left: 6px;
          z-index: 2;
          padding: 2px 9px;
          border-radius: 999px;
          background: #4f8577;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
        }
        .customer-page[dir="rtl"] .cc-nearest-badge { left: auto; right: 6px; }
        .customer-page.dark .cc-nearest-badge { color: #fff; }

        @media (max-width: 860px) {
          .cc-map-wrap { height: 320px; }
        }
      `}</style>

      <div className="centers-content">
        <h1>{t("discoverCenters")}</h1>

        {loading && <p>{t("loadingCenters")}</p>}
        {error && <p>{error === "loadCentersFailed" ? t(error) : ts(error)}</p>}

        {!loading && !error && centers.length === 0 && <p>{t("noCenters")}</p>}

        {!loading && !error && centers.length > 0 && (
          <>
            <div className={`cc-status${statusWarn ? " cc-status-warn" : ""}`} role="status">
              <span>{statusText}</span>
              {locStatus !== "locating" && !pickMode && (
                <button type="button" className="cc-retry" onClick={requestLocation}>
                  {tx("useMyLocation")}
                </button>
              )}
              <button
                type="button"
                className="cc-retry cc-retry-alt"
                onClick={() => setPickMode((on) => !on)}
              >
                {pickMode ? t("cancel") : tx("setOnMap")}
              </button>
            </div>

            <div className={`cc-map-wrap${pickMode ? " cc-picking" : ""}`} ref={mapBoxRef}>
              <MapContainer
                center={MUSCAT_CENTER}
                zoom={10}
                minZoom={3}
                maxZoom={19}
                scrollWheelZoom
                className="cc-map"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <FitToPoints points={focusPoints} fitKey={fitKey} />
                <FlyTo target={flyTarget} />
                <PickLocation active={pickMode} onPick={setManualLocation} />

                {userPos && userPos.accuracy > 0 && (
                  <Circle
                    center={[userPos.lat, userPos.lng]}
                    radius={userPos.accuracy}
                    pathOptions={{ color: "#1a73e8", weight: 1, fillColor: "#1a73e8", fillOpacity: 0.12 }}
                  />
                )}

                {userPos && (
                  <Marker
                    position={[userPos.lat, userPos.lng]}
                    icon={userIcon}
                    zIndexOffset={1000}
                    draggable
                    eventHandlers={{
                      dragend: (event) => {
                        const p = event.target.getLatLng();
                        setManualLocation(p.lat, p.lng);
                      },
                    }}
                  >
                    <Popup>
                      <div className="cc-popup">
                        <strong>{tx("youAreHere")}</strong>
                        <span>{tx("dragHint")}</span>
                      </div>
                    </Popup>
                  </Marker>
                )}

                {allBranches.map((b) => (
                  <Marker key={b.key} position={[b.lat, b.lng]} icon={icons.get(b.center._id)}>
                    <Popup>
                      <div className="cc-popup">
                        <strong>{b.center.centerName}</strong>
                        <span>{tx("branch")}: {b.name}</span>
                        {userPos && (
                          <>
                            <br />
                            <span>{tx("away", { d: formatDistance(b.distance) })}</span>
                          </>
                        )}
                        <div className="cc-popup-actions">
                          <Link className="cc-popup-btn" to={centerLink(b.center._id, b.name)}>
                            {t("viewCenter")}
                          </Link>
                          <a
                            className="cc-popup-btn cc-popup-alt"
                            href={`https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {tx("directions")}
                          </a>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            {allBranches.length === 0 && <p className="cc-map-empty">{tx("noBranchesOnMap")}</p>}
          </>
        )}

        <div className="centers-grid">
          {sorted.map(({ center, nearest }, index) => (
            <div className="center-card-customer" key={center._id}>
              {userPos && index === 0 && nearest && (
                <span className="cc-nearest-badge">{tx("nearest")}</span>
              )}

              <img src={center.image || "/logo.png"} alt={center.centerName} />

              <h3>{center.centerName}</h3>
              <p className="cc-card-loc">
                {nearest
                  ? `📍 ${nearest.name} · ${formatDistance(nearest.distance)}`
                  : center.location || t("noLocation")}
              </p>

              {nearest && (
                <button
                  type="button"
                  className="cc-map-btn"
                  title={tx("showOnMap")}
                  aria-label={tx("showOnMap")}
                  onClick={() => showOnMap(nearest)}
                >
                  🗺
                </button>
              )}

              <Link to={centerLink(center._id, nearest ? nearest.name : "")}>
                <button type="button">{t("viewCenter")}</button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </CustomerLayout>
  );
}