import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Percent,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Save,
  RotateCcw,
  ShieldCheck,
  Users,
  Megaphone,
  Info,
} from "lucide-react";
import {
  getGlobalCommissionSettings,
  saveGlobalCommissionSettings,
} from "../../api/adminCommissionService";
import { formatDateTime } from "../../utils/timezone";
import {
  FieldError,
  getInputErrorStyle,
  extractBackendErrors,
} from "../../utils/validation";

const PROFILE_META = [
  {
    key: "normal",
    title: "Associate Commission (%)",
    subtitle: "Applies to Associate accounts",
    badgeLabel: "Associate",
    accentColor: "#1d4ed8",
    accentBg: "rgba(37, 99, 235, 0.1)",
    cardBorder: "#dbeafe",
    cardBg: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
    podClass: "adm-pod-steel",
    icon: Users,
    requiredOnEmpty: true,
  },
  {
    key: "advertiser",
    title: "Advertiser Commission (%)",
    subtitle: "Applies to approved Advertiser accounts",
    badgeLabel: "Advertiser",
    accentColor: "#7e22ce",
    accentBg: "rgba(147, 51, 234, 0.1)",
    cardBorder: "#e9d5ff",
    cardBg: "linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)",
    podClass: "adm-pod-purple",
    icon: Megaphone,
    requiredOnEmpty: false,
  },
];

const toBasisPoints = (val) => {
  if (val === "" || val === null || val === undefined) return NaN;
  const parsed = Number(val);
  if (!Number.isFinite(parsed)) return NaN;
  return Math.round(parsed * 100);
};

const formatPct = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return "0%";
  return `${num.toFixed(2).replace(/\.00$/, "")}%`;
};

const buildEmptyForm = (levels = []) => {
  const levelMap = {};
  levels.forEach((lvl) => {
    levelMap[lvl.key] = "";
  });
  return {
    direct_percent: "",
    reward_level_1_percent: "",
    reward_level_2_percent: "",
    levels: levelMap,
  };
};

const entryToFormValues = (entry, levels = []) => {
  const hasRecord =
    entry?.exists !== false &&
    entry?.data?.direct_percent !== null &&
    entry?.data?.direct_percent !== undefined;

  if (!hasRecord) {
    return buildEmptyForm(levels);
  }

  const levelMap = {};
  levels.forEach((lvl) => {
    const found = (entry.data.levels || []).find(
      (item) => item.key === lvl.key,
    );
    levelMap[lvl.key] =
      found && found.percent !== null && found.percent !== undefined
        ? String(found.percent)
        : "0";
  });

  return {
    direct_percent: String(entry.data.direct_percent ?? 0),
    reward_level_1_percent: String(entry.data.reward_level_1_percent ?? 0),
    reward_level_2_percent: String(entry.data.reward_level_2_percent ?? 0),
    levels: levelMap,
  };
};

const isFormCompletelyBlank = (form, levels = []) => {
  if (!form) return true;
  if (String(form.direct_percent ?? "").trim() !== "") return false;
  if (String(form.reward_level_1_percent ?? "").trim() !== "") return false;
  if (String(form.reward_level_2_percent ?? "").trim() !== "") return false;
  return levels.every(
    (lvl) => String(form.levels?.[lvl.key] ?? "").trim() === "",
  );
};

const computeProfileSummary = (form, levels = []) => {
  const isBlank = isFormCompletelyBlank(form, levels);
  const directBp = toBasisPoints(form?.direct_percent);
  const rewardL1Bp = toBasisPoints(form?.reward_level_1_percent);
  const rewardL2Bp = toBasisPoints(form?.reward_level_2_percent);

  let levelBpSum = 0;
  let hasInvalidNumber =
    Number.isNaN(directBp) ||
    Number.isNaN(rewardL1Bp) ||
    Number.isNaN(rewardL2Bp) ||
    directBp < 0 ||
    directBp > 10000 ||
    rewardL1Bp < 0 ||
    rewardL1Bp > 10000 ||
    rewardL2Bp < 0 ||
    rewardL2Bp > 10000;

  levels.forEach((lvl) => {
    const bp = toBasisPoints(form?.levels?.[lvl.key]);
    if (Number.isNaN(bp) || bp < 0 || bp > 10000) {
      hasInvalidNumber = true;
    } else {
      levelBpSum += bp;
    }
  });

  const validDirectBp = Number.isNaN(directBp) ? 0 : Math.max(0, directBp);
  const validRewardL1Bp = Number.isNaN(rewardL1Bp)
    ? 0
    : Math.max(0, rewardL1Bp);
  const validRewardL2Bp = Number.isNaN(rewardL2Bp)
    ? 0
    : Math.max(0, rewardL2Bp);
  const rewardTotalBp = validRewardL1Bp + validRewardL2Bp;
  const totalBp = validDirectBp + levelBpSum + rewardTotalBp;
  const unallocatedBp = 10000 - totalBp;

  return {
    isBlank,
    hasInvalidNumber,
    directPercent: validDirectBp / 100,
    levelTotalPercent: levelBpSum / 100,
    rewardLevel1Percent: validRewardL1Bp / 100,
    rewardLevel2Percent: validRewardL2Bp / 100,
    rewardTotalPercent: rewardTotalBp / 100,
    totalPercent: totalBp / 100,
    unallocatedPercent: unallocatedBp / 100,
    exceeds100: totalBp > 10000,
    isValidSplit: !hasInvalidNumber && totalBp >= 0 && totalBp <= 10000,
  };
};

function AdminCommissionSettingsPage() {
  const [profilesData, setProfilesData] = useState({
    normal: null,
    advertiser: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // Dynamic level schema metadata from backend (Level 2)
  const [levelsMeta, setLevelsMeta] = useState([]);
  const [conversionRateInr, setConversionRateInr] = useState(100);

  // Single unified form state for BOTH Normal User and Advertiser
  const [formsState, setFormsState] = useState({
    normal: buildEmptyForm([]),
    advertiser: buildEmptyForm([]),
  });

  // Validation & feedback state
  const [fieldErrors, setFieldErrors] = useState({});
  const [formBannerError, setFormBannerError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");

  const showToast = (msg, type = "success") => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const applyServerProfilesToState = useCallback(
    (profiles, fallbackData = null, fallbackExists = false) => {
      const resolvedProfiles = profiles || {
        normal: { exists: fallbackExists, data: fallbackData },
        advertiser: { exists: false, data: null },
      };

      const rawLevels =
        resolvedProfiles?.normal?.data?.levels ||
        resolvedProfiles?.advertiser?.data?.levels ||
        fallbackData?.levels ||
        [];
      const filteredLevels = (Array.isArray(rawLevels) ? rawLevels : [])
        .filter((l) => [2, 3, 4, 5].includes(Number(l.level)))
        .sort((a, b) => Number(a.level) - Number(b.level))
        .map((l) => ({
          level: l.level,
          key: l.key,
          label: l.label || `Level ${l.level}`,
        }));

      setLevelsMeta(filteredLevels);
      setProfilesData(resolvedProfiles);

      const convRate =
        resolvedProfiles?.normal?.data?.diamond_conversion_rate ||
        resolvedProfiles?.advertiser?.data?.diamond_conversion_rate ||
        fallbackData?.diamond_conversion_rate;
      if (convRate) {
        setConversionRateInr(Number(convRate) || 100);
      }

      setFormsState({
        normal: entryToFormValues(resolvedProfiles?.normal, filteredLevels),
        advertiser: entryToFormValues(
          resolvedProfiles?.advertiser,
          filteredLevels,
        ),
      });
    },
    [],
  );

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      setFieldErrors({});
      setFormBannerError("");
      const res = await getGlobalCommissionSettings("normal");
      if (res && res.status === "success" && (res.profiles || res.data)) {
        applyServerProfilesToState(res.profiles, res.data, res.exists);
      } else {
        setLoadError(res?.message || "Unable to load Commission Settings.");
      }
    } catch (err) {
      console.error("Error fetching Commission Settings:", err);
      const { message } = extractBackendErrors(err);
      setLoadError(
        message || "Failed to load Commission Settings from server.",
      );
    } finally {
      setLoading(false);
    }
  }, [applyServerProfilesToState]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const summaries = useMemo(
    () => ({
      normal: computeProfileSummary(formsState.normal, levelsMeta),
      advertiser: computeProfileSummary(formsState.advertiser, levelsMeta),
    }),
    [formsState, levelsMeta],
  );

  const canSubmit = useMemo(() => {
    const normalOk = summaries.normal.isValidSplit;
    const advOptionalSkipped =
      !profilesData?.advertiser?.exists && summaries.advertiser.isBlank;
    const advOk = advOptionalSkipped || summaries.advertiser.isValidSplit;
    return normalOk && advOk;
  }, [summaries, profilesData]);

  const handleFieldChange = (
    profileKey,
    fieldKey,
    value,
    isLevelField = false,
  ) => {
    setFormsState((prev) => {
      const currentProfile = prev[profileKey] || buildEmptyForm(levelsMeta);
      const updatedProfile = isLevelField
        ? {
            ...currentProfile,
            levels: { ...(currentProfile.levels || {}), [fieldKey]: value },
          }
        : { ...currentProfile, [fieldKey]: value };
      return { ...prev, [profileKey]: updatedProfile };
    });

    const errKey = `${profileKey}.${fieldKey}`;
    const totalErrKey = `${profileKey}.total_percent`;
    if (fieldErrors[errKey] || fieldErrors[totalErrKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        delete next[totalErrKey];
        return next;
      });
    }
    if (formBannerError) {
      setFormBannerError("");
    }
  };

  const validateAndBuildPayloads = () => {
    const errors = {};
    const profilesPayload = {};

    PROFILE_META.forEach((meta) => {
      const pKey = meta.key;
      const form = formsState[pKey] || buildEmptyForm(levelsMeta);
      const alreadyExists = Boolean(profilesData?.[pKey]?.exists);

      // Allow leaving Advertiser completely empty if not yet configured
      if (
        !meta.requiredOnEmpty &&
        !alreadyExists &&
        isFormCompletelyBlank(form, levelsMeta)
      ) {
        return;
      }

      let totalBp = 0;
      const checkField = (rawVal, fieldName, label) => {
        const errKey = `${pKey}.${fieldName}`;
        if (
          rawVal === "" ||
          rawVal === null ||
          rawVal === undefined ||
          String(rawVal).trim() === ""
        ) {
          errors[errKey] = `${label} is required.`;
          return 0;
        }
        const num = Number(rawVal);
        if (!Number.isFinite(num)) {
          errors[errKey] = `${label} must be a valid number.`;
          return 0;
        }
        if (num < 0) {
          errors[errKey] = `${label} cannot be negative.`;
          return 0;
        }
        if (num > 100) {
          errors[errKey] = `${label} cannot exceed 100%.`;
          return 0;
        }
        const bp = Math.round(num * 100);
        totalBp += bp;
        return Number(num.toFixed(2));
      };

      const built = {
        direct_percent: checkField(
          form.direct_percent,
          "direct_percent",
          `${meta.badgeLabel} Direct Income (%)`,
        ),
        reward_level_1_percent: checkField(
          form.reward_level_1_percent,
          "reward_level_1_percent",
          `${meta.badgeLabel} Reward Level 1 (%)`,
        ),
        reward_level_2_percent: checkField(
          form.reward_level_2_percent,
          "reward_level_2_percent",
          `${meta.badgeLabel} Reward Level 2 (%)`,
        ),
      };

      levelsMeta.forEach((lvl) => {
        built[lvl.key] = checkField(
          form.levels?.[lvl.key],
          lvl.key,
          `${meta.badgeLabel} ${lvl.label} (%)`,
        );
      });

      const hasFieldErrors = Object.keys(errors).some((k) =>
        k.startsWith(`${pKey}.`),
      );
      if (!hasFieldErrors && totalBp > 10000) {
        const totalPct = (totalBp / 100).toFixed(2).replace(/\.00$/, "");
        const excessPct = ((totalBp - 10000) / 100)
          .toFixed(2)
          .replace(/\.00$/, "");
        errors[`${pKey}.total_percent`] =
          `${meta.badgeLabel}: Total distribution cannot exceed 100%. Current total is ${totalPct}% (exceeds by ${excessPct}%).`;
      }

      if (!Object.keys(errors).some((k) => k.startsWith(`${pKey}.`))) {
        profilesPayload[pKey] = built;
      }
    });

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormBannerError(Object.values(errors)[0]);
      return null;
    }

    setFormBannerError("");
    return profilesPayload;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const profilesPayload = validateAndBuildPayloads();
    if (!profilesPayload) {
      return;
    }

    try {
      setSaving(true);
      setFormBannerError("");
      setFieldErrors({});
      const res = await saveGlobalCommissionSettings({
        profiles: profilesPayload,
      });

      if (res && res.status === "success" && (res.profiles || res.data)) {
        applyServerProfilesToState(res.profiles, res.data, true);
        showToast(
          res.message || "Commission Settings updated successfully!",
          "success",
        );
      } else {
        setFormBannerError(
          res?.message || "Failed to save Commission Settings.",
        );
      }
    } catch (err) {
      console.error("Error saving Commission Settings:", err);
      const { message, errors: backendErrors } = extractBackendErrors(err);
      if (backendErrors && Object.keys(backendErrors).length > 0) {
        const flatErrors = {};
        Object.entries(backendErrors).forEach(([k, v]) => {
          flatErrors[k] = Array.isArray(v) ? v[0] : v;
        });
        setFieldErrors(flatErrors);
      }
      setFormBannerError(
        message || "Validation failed while saving Commission Settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetToSaved = () => {
    setFieldErrors({});
    setFormBannerError("");
    applyServerProfilesToState(profilesData);
    showToast("Settings reset to last saved values.", "info");
  };

  const normalSummary = summaries.normal;
  const advertiserSummary = summaries.advertiser;
  const hasAnyError = !canSubmit;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "1.4rem",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Toast Alert Notification */}
      {toastMessage && (
        <div
          style={{
            backgroundColor: toastType === "error" ? "#fef2f2" : "#ecfdf5",
            color: toastType === "error" ? "#b91c1c" : "#047857",
            border: `1.5px solid ${toastType === "error" ? "#fecaca" : "#a7f3d0"}`,
            padding: "0.9rem 1.35rem",
            borderRadius: "14px",
            fontWeight: 700,
            fontSize: "0.86rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.65rem",
            boxShadow: "0 4px 14px rgba(0,0,0,0.06)",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}
          >
            {toastType === "error" ? (
              <AlertTriangle size={18} color="#dc2626" />
            ) : (
              <CheckCircle2 size={18} color="#059669" />
            )}
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage("")}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "inherit",
              padding: "0.2rem",
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* 1. Executive 3D Luxury Hero Banner */}
      <div className="adm-hero-banner">
        <div className="adm-hero-top-row">
          <div className="adm-hero-pod-3d adm-pod-purple">
            <Percent size={32} strokeWidth={2.4} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "0.35rem",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#9333ea",
                  background: "rgba(147, 51, 234, 0.08)",
                  padding: "3px 10px",
                  borderRadius: "9999px",
                  border: "1px solid rgba(147, 51, 234, 0.2)",
                }}
              >
                ● REVENUE DISTRIBUTION ENGINE
              </span>
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: !hasAnyError ? "#059669" : "#dc2626",
                  background: !hasAnyError
                    ? "rgba(5, 150, 105, 0.08)"
                    : "rgba(220, 38, 38, 0.08)",
                  padding: "3px 10px",
                  borderRadius: "9999px",
                  border: `1px solid ${!hasAnyError ? "rgba(5, 150, 105, 0.2)" : "rgba(220, 38, 38, 0.2)"}`,
                }}
              >
                ● Associate:{" "}
                {normalSummary.totalPercent.toFixed(1).replace(/\.0$/, "")}% •
                Advertiser:{" "}
                {advertiserSummary.isBlank
                  ? "Inheriting Associate"
                  : `${advertiserSummary.totalPercent.toFixed(1).replace(/\.0$/, "")}%`}
              </span>
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: "var(--adm-fs-hero)",
                fontWeight: 800,
                color: "#0f172a",
                letterSpacing: "-0.025em",
              }}
            >
              Commission &amp; Revenue Settings
            </h1>
            <p
              style={{
                margin: "0.25rem 0 0 0",
                fontSize: "0.85rem",
                color: "#64748b",
                maxWidth: "720px",
                lineHeight: 1.5,
              }}
            >
              Configure dynamic splits for Associates and Advertisers in a
              single form. Any combined total up to 100% is valid — unallocated
              share remains with the company.
            </p>
          </div>

          <div style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="adm-hero-btn-primary"
              onClick={fetchSettings}
              disabled={loading || saving}
              style={{ padding: "0.75rem 1.4rem", fontSize: "0.86rem" }}
            >
              <RefreshCw
                size={16}
                strokeWidth={2.4}
                className={loading ? "animate-spin" : ""}
              />
              <span>Refresh Matrix</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loading or Error State */}
      {loading ? (
        <div
          className="adm-table-card"
          style={{ padding: "3.5rem", textAlign: "center", color: "#64748b" }}
        >
          <div
            className="adm-3d-pod adm-pod-purple admFloatPodSlow"
            style={{
              width: "48px",
              height: "48px",
              margin: "0 auto 1rem auto",
            }}
          >
            <Percent size={24} />
          </div>
          <div
            style={{ fontWeight: 800, fontSize: "0.98rem", color: "#0f172a" }}
          >
            Loading Commission Settings...
          </div>
          <p
            style={{
              margin: "0.35rem 0 0 0",
              fontSize: "0.82rem",
              color: "#94a3b8",
            }}
          >
            Reading Associate &amp; Advertiser configuration from database
          </p>
        </div>
      ) : loadError ? (
        <div
          style={{
            background: "#fef2f2",
            border: "1.5px solid #fecaca",
            color: "#991b1b",
            padding: "1.25rem",
            borderRadius: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}
          >
            <AlertTriangle size={20} color="#dc2626" />
            <div>
              <strong style={{ display: "block", fontSize: "0.92rem" }}>
                Error Loading Commission Configuration:
              </strong>
              <span style={{ fontSize: "0.82rem", color: "#b91c1c" }}>
                {loadError}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="adm-hero-btn-primary"
            onClick={fetchSettings}
            style={{ padding: "0.5rem 1rem", fontSize: "0.82rem" }}
          >
            Retry Connection
          </button>
        </div>
      ) : (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
        >
          {/* SECTION A: Unified Single Form for Normal User & Advertiser */}
          <div
            className="adm-table-card"
            style={{
              padding: "1.6rem",
              borderRadius: "20px",
              border: "1.5px solid #e2e8f0",
              boxShadow: "0 8px 24px -4px rgba(15, 23, 42, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                marginBottom: "1.25rem",
                paddingBottom: "0.85rem",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                  }}
                >
                  <div
                    className="adm-3d-pod adm-pod-steel"
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "8px",
                    }}
                  >
                    <Percent size={16} strokeWidth={2.4} />
                  </div>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "var(--adm-fs-h2)",
                      fontWeight: 800,
                      color: "#0f172a",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    Section A — Commission Percentage Configuration
                  </h2>
                </div>
                <p
                  style={{
                    margin: "0.35rem 0 0 0",
                    fontSize: "0.84rem",
                    color: "#64748b",
                    lineHeight: 1.5,
                  }}
                >
                  Set Associate and Advertiser commission splits in a single
                  form. Level 3, 4 &amp; 5 income applies strictly to users with{" "}
                  <code
                    style={{
                      background: "#f1f5f9",
                      padding: "1px 5px",
                      borderRadius: "4px",
                      fontSize: "0.78rem",
                    }}
                  >
                    staff_status = 1
                  </code>
                  . Distributing 100% is optional (0% – 100% allowed).
                </p>
              </div>

              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: "9999px",
                  fontSize: "0.74rem",
                  fontWeight: 800,
                  background: "rgba(13, 148, 136, 0.08)",
                  color: "#0f766e",
                  border: "1px solid rgba(13, 148, 136, 0.25)",
                }}
              >
                ● Flexible Split (0% – 100%)
              </span>
            </div>

            {formBannerError && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1.5px solid #fecaca",
                  color: "#991b1b",
                  borderRadius: "12px",
                  padding: "0.85rem 1.15rem",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  marginBottom: "1.35rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.55rem",
                }}
              >
                <AlertTriangle size={18} color="#dc2626" />
                <span>{formBannerError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <style>{`
                .adm-comm-profiles-grid {
                  display: grid;
                  grid-template-columns: repeat(auto-fit, minmax(min(100%, 480px), 1fr));
                  gap: 1.35rem;
                }
                .adm-comm-inputs-grid {
                  display: grid;
                  grid-template-columns: repeat(2, minmax(0, 1fr));
                  gap: 1rem;
                }
                @media (max-width: 560px) {
                  .adm-comm-inputs-grid {
                    grid-template-columns: 1fr;
                  }
                }
              `}</style>
              {/* Side-by-side Normal User & Advertiser input cards inside one single form */}
              <div className="adm-comm-profiles-grid">
                {PROFILE_META.map((meta) => {
                  const IconComp = meta.icon;
                  const pKey = meta.key;
                  const form = formsState[pKey] || buildEmptyForm(levelsMeta);
                  const summary = summaries[pKey];
                  const isConfigured = Boolean(profilesData?.[pKey]?.exists);
                  const showOptionalNotice =
                    !meta.requiredOnEmpty && !isConfigured && summary.isBlank;
                  const totalErr = fieldErrors[`${pKey}.total_percent`];

                  const regularLevels = levelsMeta.filter(
                    (lvl) => Number(lvl.level) < 3,
                  );
                  const staffLevels = levelsMeta.filter(
                    (lvl) => Number(lvl.level) >= 3,
                  );

                  const mapLevelInput = (lvl) => ({
                    fieldKey: lvl.key,
                    label: `${lvl.label} Income (%)`,
                    staffOnly: Number(lvl.level) >= 3,
                    labelColor: Number(lvl.level) >= 3 ? "#7e22ce" : "#92400e",
                    borderColor: Number(lvl.level) >= 3 ? "#e9d5ff" : "#fde68a",
                    value: form.levels?.[lvl.key] ?? "",
                    isLevel: true,
                  });

                  const profileInputs = [
                    {
                      fieldKey: "direct_percent",
                      label: "Direct Sponsor Income (%)",
                      labelColor: "#1e3a8a",
                      borderColor: "#e2e8f0",
                      value: form.direct_percent,
                      isLevel: false,
                    },
                    ...regularLevels.map(mapLevelInput),
                    {
                      fieldKey: "reward_level_1_percent",
                      label: "Reward L1 — Direct Sponsor (%)",
                      labelColor: "#0f766e",
                      borderColor: "#ccfbf1",
                      value: form.reward_level_1_percent,
                      isLevel: false,
                    },
                    {
                      fieldKey: "reward_level_2_percent",
                      label: "Reward L2 — Upline Sponsor (%)",
                      labelColor: "#0f766e",
                      borderColor: "#ccfbf1",
                      value: form.reward_level_2_percent,
                      isLevel: false,
                    },
                    ...staffLevels.map(mapLevelInput),
                  ];

                  return (
                    <div
                      key={pKey}
                      style={{
                        minWidth: 0,
                        background: meta.cardBg,
                        border: `1.5px solid ${summary.exceeds100 || totalErr ? "#fca5a5" : meta.cardBorder}`,
                        borderRadius: "18px",
                        padding: "1.35rem",
                        boxShadow: "0 4px 14px rgba(15, 23, 42, 0.03)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "1rem",
                      }}
                    >
                      {/* Card Header */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "0.75rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.65rem",
                          }}
                        >
                          <div
                            className={`adm-3d-pod ${meta.podClass}`}
                            style={{
                              width: "34px",
                              height: "34px",
                              borderRadius: "10px",
                              flexShrink: 0,
                            }}
                          >
                            <IconComp size={16} strokeWidth={2.4} />
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: "0.96rem",
                                fontWeight: 800,
                                color: "#0f172a",
                              }}
                            >
                              {meta.title}
                            </div>
                            <div
                              style={{
                                fontSize: "0.73rem",
                                color: "#64748b",
                                fontWeight: 600,
                              }}
                            >
                              {meta.subtitle}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              fontSize: "0.68rem",
                              fontWeight: 800,
                              padding: "3px 9px",
                              borderRadius: "9999px",
                              background: isConfigured ? "#ecfdf5" : "#fef3c7",
                              color: isConfigured ? "#047857" : "#b45309",
                              border: isConfigured
                                ? "1px solid #a7f3d0"
                                : "1px solid #fde68a",
                            }}
                          >
                            {isConfigured ? "Configured" : "Not Set"}
                          </span>
                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              padding: "3px 9px",
                              borderRadius: "9999px",
                              background: summary.exceeds100
                                ? "#fef2f2"
                                : meta.accentBg,
                              color: summary.exceeds100
                                ? "#dc2626"
                                : meta.accentColor,
                              border: `1px solid ${summary.exceeds100 ? "#fecaca" : meta.cardBorder}`,
                            }}
                          >
                            Total:{" "}
                            {summary.totalPercent
                              .toFixed(2)
                              .replace(/\.00$/, "")}
                            %
                          </span>
                        </div>
                      </div>

                      {/* 2x2 Input Grid (Always 2 inputs per row on desktop/tablet) */}
                      <div className="adm-comm-inputs-grid">
                        {profileInputs.map((inp) => (
                          <div
                            key={inp.fieldKey}
                            style={{
                              minWidth: 0,
                              background: "#ffffff",
                              border: `1px solid ${inp.borderColor}`,
                              borderRadius: "12px",
                              padding: "1rem",
                            }}
                          >
                            <label
                              htmlFor={`${pKey}_${inp.fieldKey}`}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "0.4rem",
                                fontSize: "0.8rem",
                                fontWeight: 800,
                                color: inp.labelColor,
                                marginBottom: "0.45rem",
                                flexWrap: "wrap",
                              }}
                            >
                              <span>{inp.label}</span>
                              {inp.staffOnly && (
                                <span
                                  style={{
                                    fontSize: "0.66rem",
                                    fontWeight: 800,
                                    padding: "2px 7px",
                                    borderRadius: "9999px",
                                    background: "rgba(126, 34, 206, 0.1)",
                                    color: "#7e22ce",
                                    border:
                                      "1px solid rgba(126, 34, 206, 0.25)",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  Staff Only
                                </span>
                              )}
                            </label>
                            <div style={{ position: "relative" }}>
                              <input
                                id={`${pKey}_${inp.fieldKey}`}
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={inp.value}
                                onChange={(e) =>
                                  handleFieldChange(
                                    pKey,
                                    inp.fieldKey,
                                    e.target.value,
                                    inp.isLevel,
                                  )
                                }
                                placeholder="0 - 100"
                                className="adm-toolbar-input"
                                style={{
                                  width: "100%",
                                  height: "48px",
                                  padding: "0 34px 0 14px",
                                  fontSize: "1rem",
                                  fontWeight: 800,
                                  color: "#0f172a",
                                  boxSizing: "border-box",
                                  ...getInputErrorStyle(
                                    fieldErrors[`${pKey}.${inp.fieldKey}`],
                                  ),
                                }}
                              />
                              <span
                                style={{
                                  position: "absolute",
                                  right: "13px",
                                  top: "50%",
                                  transform: "translateY(-50%)",
                                  fontWeight: 800,
                                  color: "#94a3b8",
                                  fontSize: "0.92rem",
                                }}
                              >
                                %
                              </span>
                            </div>
                            <FieldError
                              error={fieldErrors[`${pKey}.${inp.fieldKey}`]}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Card Footer Breakdown */}
                      <div
                        style={{
                          paddingTop: "0.65rem",
                          borderTop: "1px dashed #cbd5e1",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "0.5rem",
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          color: summary.exceeds100 ? "#dc2626" : "#475569",
                        }}
                      >
                        <span>
                          {showOptionalNotice
                            ? "Optional until set by Admin"
                            : summary.exceeds100
                              ? `Exceeds 100% by ${Math.abs(summary.unallocatedPercent).toFixed(2).replace(/\.00$/, "")}%`
                              : `Distributed: ${summary.totalPercent.toFixed(2).replace(/\.00$/, "")}% • Unallocated / Company Share: ${summary.unallocatedPercent.toFixed(2).replace(/\.00$/, "")}%`}
                        </span>
                        <span style={{ color: "#0f766e" }}>
                          💎 ₹
                          {conversionRateInr.toFixed(2).replace(/\.00$/, "")} =
                          1 Diamond
                        </span>
                      </div>
                      <FieldError error={totalErr} />
                    </div>
                  );
                })}
              </div>

              {/* Realtime Distribution Balance Bar + Single Save Action */}
              <div
                style={{
                  marginTop: "1.4rem",
                  padding: "1.2rem 1.4rem",
                  borderRadius: "16px",
                  border: !hasAnyError
                    ? "1.5px solid #86efac"
                    : "1.5px solid #fca5a5",
                  background: !hasAnyError
                    ? "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)"
                    : "linear-gradient(135deg, #fef2f2 0%, #fff1f2 100%)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "1.25rem",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.03)",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                    }}
                  >
                    {!hasAnyError ? (
                      <CheckCircle2 size={20} color="#059669" />
                    ) : (
                      <AlertTriangle size={20} color="#dc2626" />
                    )}
                    <span
                      style={{
                        fontSize: "var(--adm-fs-stat)",
                        fontWeight: 800,
                        color: !hasAnyError ? "#166534" : "#991b1b",
                      }}
                    >
                      Associate:{" "}
                      {normalSummary.totalPercent
                        .toFixed(2)
                        .replace(/\.00$/, "")}
                      % | Advertiser:{" "}
                      {advertiserSummary.isBlank &&
                      !profilesData?.advertiser?.exists
                        ? "Inherits Associate"
                        : `${advertiserSummary.totalPercent.toFixed(2).replace(/\.00$/, "")}%`}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      color: !hasAnyError ? "#15803d" : "#b91c1c",
                      marginTop: "0.2rem",
                    }}
                  >
                    {!hasAnyError
                      ? "Ready to save — 100% distribution is not mandatory (0% to 100% allowed per user type)."
                      : "Check highlighted fields: each percentage must be 0–100% and combined total per user type cannot exceed 100%."}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "0.75rem",
                    alignItems: "center",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleResetToSaved}
                    disabled={saving}
                    style={{
                      padding: "0.65rem 1.25rem",
                      borderRadius: "10px",
                      border: "1.5px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#475569",
                      fontWeight: 800,
                      fontSize: "0.84rem",
                      cursor: saving ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !canSubmit}
                    className="adm-hero-btn-primary"
                    style={{
                      padding: "0.7rem 1.6rem",
                      fontSize: "0.88rem",
                      opacity: saving || !canSubmit ? 0.6 : 1,
                      cursor: saving || !canSubmit ? "not-allowed" : "pointer",
                    }}
                  >
                    <Save size={16} strokeWidth={2.4} />
                    <span>
                      {saving ? "Saving..." : "Save Commission Settings"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* SECTION B: Current Active Commission Settings Table */}
          <div
            className="adm-table-card"
            style={{
              padding: "1.6rem",
              borderRadius: "20px",
              border: "1.5px solid #e2e8f0",
              boxShadow: "0 8px 24px -4px rgba(15, 23, 42, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
                marginBottom: "1.25rem",
                paddingBottom: "0.85rem",
                borderBottom: "1px solid #f1f5f9",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <div
                    className="adm-3d-pod adm-pod-emerald"
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "8px",
                    }}
                  >
                    <ShieldCheck size={16} strokeWidth={2.4} />
                  </div>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "var(--adm-fs-h2)",
                      fontWeight: 800,
                      color: "#0f172a",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    Section B — Current Active Production Split Matrix
                  </h2>
                </div>
                <p
                  style={{
                    margin: "0.35rem 0 0 0",
                    fontSize: "0.84rem",
                    color: "#64748b",
                  }}
                >
                  Authoritative production rules persisted in MySQL for
                  Associates and Advertisers.
                </p>
              </div>
            </div>

            {(() => {
              const matrixRows = PROFILE_META.map((meta) => ({
                key: meta.key,
                label: meta.badgeLabel,
                badgeBg: meta.accentBg,
                badgeColor: meta.accentColor,
                entry: profilesData?.[meta.key],
              }));
              const hasAnyConfigured = matrixRows.some(
                (r) => r.entry?.exists && r.entry?.data,
              );
              const headerLevels =
                matrixRows.find((r) => r.entry?.exists && r.entry?.data)?.entry
                  ?.data?.levels || levelsMeta;

              if (!hasAnyConfigured) {
                return (
                  <div
                    style={{
                      padding: "2.5rem",
                      textAlign: "center",
                      background: "#f8fafc",
                      borderRadius: "14px",
                      border: "1.5px dashed #cbd5e1",
                      color: "#64748b",
                      fontSize: "0.9rem",
                    }}
                  >
                    No active Commission Settings record found. Configure
                    allocations (up to 100%) above and save.
                  </div>
                );
              }

              return (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      minWidth: "960px",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          background:
                            "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                          color: "#ffffff",
                          fontSize: "0.72rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        <th
                          style={{ padding: "0.9rem 1.15rem", fontWeight: 800 }}
                        >
                          User Type
                        </th>
                        <th
                          style={{ padding: "0.9rem 1.15rem", fontWeight: 800 }}
                        >
                          Direct Income
                        </th>
                        {headerLevels.map((lvl) => (
                          <th
                            key={lvl.key}
                            style={{
                              padding: "0.9rem 1.15rem",
                              fontWeight: 800,
                            }}
                          >
                            {lvl.label}
                          </th>
                        ))}
                        <th
                          style={{ padding: "0.9rem 1.15rem", fontWeight: 800 }}
                        >
                          Reward Lvl 1
                        </th>
                        <th
                          style={{ padding: "0.9rem 1.15rem", fontWeight: 800 }}
                        >
                          Reward Lvl 2
                        </th>
                        <th
                          style={{
                            padding: "0.9rem 1.15rem",
                            fontWeight: 800,
                            textAlign: "center",
                          }}
                        >
                          Total Distributed
                        </th>
                        <th
                          style={{
                            padding: "0.9rem 1.15rem",
                            fontWeight: 800,
                            textAlign: "center",
                          }}
                        >
                          Company Retained
                        </th>
                        <th
                          style={{ padding: "0.9rem 1.15rem", fontWeight: 800 }}
                        >
                          Last Updated
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {matrixRows.map((row) => {
                        const rowCfg =
                          row.entry?.exists && row.entry?.data
                            ? row.entry.data
                            : null;
                        const retainedPct = rowCfg
                          ? Math.max(
                              0,
                              roundToTwo(
                                100 - Number(rowCfg.total_percent || 0),
                              ),
                            )
                          : 0;
                        return (
                          <tr key={row.key} className="adm-table-row">
                            <td
                              style={{
                                padding: "0.85rem 1rem",
                                fontWeight: 800,
                                fontSize: "var(--adm-fs-tbl-td)",
                              }}
                            >
                              <span
                                style={{
                                  display: "inline-block",
                                  padding: "4px 10px",
                                  borderRadius: "8px",
                                  background: row.badgeBg,
                                  color: row.badgeColor,
                                  fontWeight: 800,
                                  fontSize: "0.78rem",
                                }}
                              >
                                {row.label}
                              </span>
                            </td>
                            {rowCfg ? (
                              <>
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontWeight: 800,
                                    color: "#1d4ed8",
                                    fontSize: "var(--adm-fs-tbl-td)",
                                  }}
                                >
                                  {formatPct(rowCfg.direct_percent)}
                                </td>
                                {(rowCfg.levels || []).map((lvl) => (
                                  <td
                                    key={lvl.key}
                                    style={{
                                      padding: "1.1rem",
                                      fontWeight: 800,
                                      color: "#b45309",
                                      fontSize: "1rem",
                                    }}
                                  >
                                    {formatPct(lvl.percent)}
                                  </td>
                                ))}
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontWeight: 800,
                                    color: "#0d9488",
                                    fontSize: "var(--adm-fs-tbl-td)",
                                  }}
                                >
                                  {formatPct(rowCfg.reward_level_1_percent)}
                                </td>
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontWeight: 800,
                                    color: "#0d9488",
                                    fontSize: "var(--adm-fs-tbl-td)",
                                  }}
                                >
                                  {formatPct(rowCfg.reward_level_2_percent)}
                                </td>
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontWeight: 800,
                                    color: "#059669",
                                    fontSize: "var(--adm-fs-tbl-td)",
                                    textAlign: "center",
                                  }}
                                >
                                  <span
                                    style={{
                                      background: "#ecfdf5",
                                      border: "1.5px solid #a7f3d0",
                                      padding: "4px 12px",
                                      borderRadius: "9999px",
                                      display: "inline-block",
                                    }}
                                  >
                                    {formatPct(rowCfg.total_percent)}
                                  </span>
                                </td>
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontWeight: 800,
                                    color: "#475569",
                                    fontSize: "var(--adm-fs-tbl-td)",
                                    textAlign: "center",
                                  }}
                                >
                                  {formatPct(retainedPct)}
                                </td>
                                <td
                                  style={{
                                    padding: "0.85rem 1rem",
                                    fontSize: "0.78rem",
                                    color: "#64748b",
                                  }}
                                >
                                  <div>
                                    {rowCfg.updated_at
                                      ? formatDateTime(rowCfg.updated_at)
                                      : "—"}
                                  </div>
                                  {rowCfg.updated_by_admin_name && (
                                    <div
                                      style={{
                                        fontSize: "0.72rem",
                                        color: "#3569a7",
                                        fontWeight: 700,
                                      }}
                                    >
                                      {rowCfg.updated_by_admin_name}
                                    </div>
                                  )}
                                </td>
                              </>
                            ) : (
                              <td
                                colSpan={headerLevels.length + 6}
                                style={{
                                  padding: "0.9rem 1rem",
                                  fontSize: "0.82rem",
                                  color: "#92400e",
                                  background: "#fffbeb",
                                  fontWeight: 600,
                                }}
                              >
                                Not configured yet — Advertiser accounts
                                currently inherit Associate commission
                                percentages until Admin sets an Advertiser split
                                above.
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

const roundToTwo = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export default AdminCommissionSettingsPage;
