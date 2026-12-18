import React, { useState, useEffect, useMemo } from "react";
import "./Management.css";
import { useNavigate } from "react-router-dom";
import logoImg from "../../assets/logo.png";
import CenterShell from "./CenterShell";
import { useLang } from "./centerLang";

// compares branch names without caring about spaces or letter case
const normName = (value) => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
const cleanName = (value) => String(value || "").replace(/\s+/g, " ").trim();

export default function CenterManagement() {
  const navigate = useNavigate();
  const { t, ts } = useLang();

  const [treatments, setTreatments] = useState([]);
  const [locations, setLocations] = useState([]); // the saved branches of the center
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState(""); // key of the branch box under the mouse / focus

  const user = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const loadTreatments = async () => {
      try {
        const res = await fetch(
          `http://localhost:3002/treatments/center/${user._id}`
        );
        const result = await res.json();
        if (result.message === "success") setTreatments(result.treatments);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };

    // the branches saved in the profile, so a branch without treatments is still shown
    const loadBranches = async () => {
      try {
        const res = await fetch(`http://localhost:3002/center/${user._id}`);
        const result = await res.json();
        if (result.message === "success") setLocations(result.center?.locations || []);
      } catch (error) {
        console.log(error);
      }
    };

    loadTreatments();
    loadBranches();
  }, []);

  // One group per branch: the saved branches + any branch used by a treatment.
  // Treatments without a branch (old data) go to a last group.
  const groups = useMemo(() => {
    const map = new Map();

    locations.forEach((l) => {
      const key = normName(l.name);
      if (key && !map.has(key)) map.set(key, { key, name: cleanName(l.name), items: [] });
    });

    treatments.forEach((tr) => {
      const key = normName(tr.location);
      if (key && !map.has(key)) map.set(key, { key, name: cleanName(tr.location), items: [] });
    });

    const noBranch = [];
    treatments.forEach((tr) => {
      const key = normName(tr.location);
      if (key) map.get(key).items.push(tr);
      else noBranch.push(tr);
    });

    const list = [...map.values()];
    if (noBranch.length > 0) list.push({ key: "__none__", name: "", items: noBranch, isNone: true });
    return list;
  }, [treatments, locations]);

  const handleDelete = async (treatment) => {
    if (!window.confirm(t("confirmDelete", { name: treatment.name }))) return;

    try {
      const res = await fetch(`http://localhost:3002/treatments/${treatment._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (result.message === "success") {
        setTreatments(treatments.filter((x) => x._id !== treatment._id));
      } else {
        alert(ts(result.message));
      }
    } catch (error) {
      alert(t("serverError"));
    }
  };

  return (
    <CenterShell active="management">
      <style>{`
        .cm-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(310px, 100%), 1fr));
          gap: 24px;
          width: 100%;
          max-width: 1100px;
          margin: 0 auto 10px;
          align-items: start;
        }

        /* one box per branch */
        .cm-grid > .cm-branch {
          position: relative;
          isolation: isolate;
          width: 100%;
          max-width: none;
          margin: 0;
          overflow: visible;
          transition:
            transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1),
            opacity 0.3s ease,
            filter 0.3s ease,
            box-shadow 0.3s ease;
        }
        .cm-grid > .cm-branch > .box-header {
          border-top-left-radius: inherit;
          border-top-right-radius: inherit;
        }

        /* the light behind the box */
        .cm-grid > .cm-branch::before {
          content: "";
          position: absolute;
          inset: -4px;
          z-index: -1;
          border-radius: 22px;
          background: linear-gradient(135deg, #79a99d, #76a37b 55%, #b7d9b0);
          filter: blur(22px);
          opacity: 0;
          transform: scale(0.96);
          pointer-events: none;
          transition: opacity 0.3s ease, transform 0.3s ease;
        }

        /* the box under the mouse: lifts and glows */
        .cm-grid > .cm-branch.cm-active {
          z-index: 2;
          transform: translateY(-8px);
          box-shadow:
            0 0 0 1px rgba(118, 163, 123, 0.65),
            0 22px 44px rgba(118, 163, 123, 0.35);
        }
        .cm-grid > .cm-branch.cm-active::before {
          opacity: 0.7;
          transform: scale(1.02);
        }

        /* the other boxes become dimmer */
        .cm-grid > .cm-branch.cm-dim {
          opacity: 0.5;
          filter: saturate(0.55) brightness(0.92);
          transform: scale(0.985);
        }

        .cm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }
        .cm-branch-name {
          font-weight: 700;
          overflow-wrap: anywhere;
        }
        .cm-count {
          font-size: 12px;
          font-weight: 700;
          padding: 3px 11px;
          border-radius: 999px;
          white-space: nowrap;
          background: color-mix(in srgb, currentColor 18%, transparent);
        }

        .cm-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .cm-meta {
          font-size: 12px;
          opacity: 0.7;
        }
        .cm-empty {
          margin: 0;
          padding: 15px;
          text-align: center;
          font-size: 14px;
          opacity: 0.7;
        }

        @media (prefers-reduced-motion: reduce) {
          .cm-grid > .cm-branch,
          .cm-grid > .cm-branch::before {
            transition: none;
          }
          .cm-grid > .cm-branch.cm-active,
          .cm-grid > .cm-branch.cm-dim {
            transform: none;
          }
        }
      `}</style>

      <img
        src={logoImg}
        alt="HCS Logo"
        className="profile-logo"
        style={{ width: "180px", marginBottom: "10px" }}
      />

      <h2 className="title">{t("centerManagement")}</h2>

      {loading && <p style={{ padding: 15 }}>{t("loading")}</p>}
      {!loading && groups.length === 0 && (
        <p style={{ padding: 15 }}>{t("noTreatments")}</p>
      )}

      <div className="cm-grid">
        {groups.map((group) => {
          const state = hovered === group.key ? " cm-active" : hovered ? " cm-dim" : "";

          return (
            <div
              key={group.key}
              className={`categories-box cm-branch${state}`}
              onMouseEnter={() => setHovered(group.key)}
              onMouseLeave={() => setHovered("")}
              onFocus={() => setHovered(group.key)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setHovered("");
              }}
            >
              <div className="box-header cm-header">
                <span className="cm-branch-name">
                  {group.isNone ? t("noBranch") : `📍 ${group.name}`}
                </span>
                <span className="cm-count">
                  {t("branchTreatmentsCount", { n: group.items.length })}
                </span>
              </div>

              {group.items.length === 0 && (
                <p className="cm-empty">{t("noTreatmentsInBranch")}</p>
              )}

              {group.items.map((tr) => (
                <div key={tr._id} className="category-row">
                  <div className="cm-info">
                    <span className="category-name">{tr.name}</span>
                    {tr.price !== undefined && tr.price !== null && (
                      <small className="cm-meta">
                        {tr.price} {t("omr")}
                        {tr.duration ? ` · ${tr.duration} ${t("minShort")}` : ""}
                      </small>
                    )}
                  </div>
                  <div className="action-buttons">
                    <button
                      className="btn-dark"
                      onClick={() =>
                        navigate("/center/edit-treatment", { state: { treatment: tr } })
                      }
                    >
                      {t("edit")}
                    </button>
                    <button className="btn-dark delete-btn" onClick={() => handleDelete(tr)}>
                      {t("delete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <button className="add-category-btn" onClick={() => navigate("/center/add-treatment")}>
        {t("addTreatment")}
      </button>
    </CenterShell>
  );
}