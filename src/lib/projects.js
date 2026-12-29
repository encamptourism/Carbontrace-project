const TYPES = [
  [/solar|photovolt/i, "solar"], [/wind/i, "wind"], [/water|hydro/i, "water"],
  [/biogas|biomass|biochar|waste/i, "bio"], [/forest|tree|plantation|mangrove|bamboo/i, "forest"],
];
// Low ground to high. The first colour is always dark enough for white text.
const LAND = {
  forest: ["#0c3b2e", "#1b5e3f", "#3c8a4e", "#7fb95a", "#cfe08a"],
  solar: ["#43203f", "#8c3148", "#d9623a", "#f4a437", "#ffe08c"],
  wind: ["#1b3c6b", "#386ba3", "#6da1ce", "#a9cee6", "#e9f4fb"],
  water: ["#073a52", "#0b6580", "#2394a6", "#77c6c6", "#d5f0e8"],
  bio: ["#2f3212", "#5b5c1d", "#94892b", "#cdb64c", "#f1e3a0"],
  land: ["#26363d", "#456068", "#7a9391", "#b3c1b3", "#e6e9d8"],
};
export const landOf = (type) => LAND[TYPES.find(([re]) => re.test(type || ""))?.[1] || "land"];
export const WORLD = ["#06303a", "#0b5560", "#1b7a5a", "#4a9c50", "#9cc353", "#e6cf55", "#ee9a35"];

// Fallback 8 default stages matching backend stageService.DEFAULT_STAGES.
// Live pages prefer stages loaded from /api/v1/project-onboarding/stages so admin-inserted stages appear automatically.
export const STEPS = [
  ["draft", "Draft", "Start saving your basic project details."],
  ["submitted", "Submit", "Project submitted for onboarding intake."],
  ["document_pending", "Document Pending", "Upload required project documents and multiple video files."],
  ["payment_pending", "Payment Pending", "Submit onboarding fee payment details or receipt proof."],
  ["processing", "Processing", "CarbonTrace reviews details, documents, videos, and payment."],
  ["approved", "Approved", "Project approved after review and verification."],
  ["active", "Active", "Live project ready for carbon credit creation and retirement."],
  ["inactive", "Inactive", "Paused or deactivated project."],
];
export const normalizeStages = (apiStages) => {
  if (!Array.isArray(apiStages) || apiStages.length === 0) {
    return STEPS.map(([key, name, description], i) => ({ key, name, description, order: (i + 1) * 10 }));
  }
  return apiStages.map((s) => ({
    key: s.key,
    name: s.name || s.key,
    description: s.description || "",
    order: s.order || 0,
    color: s.color || "",
    requirements: s.requirements || {},
    allowedRoles: s.allowedRoles || [],
    customFields: s.customFields || [],
  }));
};

// Statuses from the older 6-step approval, all part of Processing now.
const OLD = new Set(["under_review", "approved_for_verification", "verifier_assigned", "under_audit", "vr_vs_submitted"]);
const currentKey = (s) => { const key = String(s || "draft").toLowerCase(); return OLD.has(key) ? "processing" : key; };
export const stageKeyOf = (p) => currentKey(p?.currentStage || p?.status);

export const stepOf = (p, stages) => {
  const list = Array.isArray(stages) && stages.length ? stages : normalizeStages();
  const key = stageKeyOf(p);
  const idx = list.findIndex((s) => s.key === key);
  return idx + 1; // 0 when this stage isn't in the list
};

export const isRejected = (p) => p?.status === "rejected" || stageKeyOf(p) === "rejected";
export const isInactive = (p) => stageKeyOf(p) === "inactive";

// Owners work on a project through the intake stages, and in any stage an admin has added and opened to owners.
const INTAKE = ["draft", "submitted", "document_pending", "payment_pending", "rejected"];
export const ownerMayEnter = (stage) => Boolean(stage?.allowedRoles?.some((r) => r === "owner" || r === "client"));
export const canEdit = (p, stages) => {
  const key = stageKeyOf(p);
  return INTAKE.includes(key) || (!STEPS.some(([k]) => k === key) && ownerMayEnter(stages?.find((s) => s.key === key)));
};

// The server lets owners change the details only in these stages, and delete only a draft.
export const canEditDetails = (p) => ["draft", "submitted", "document_pending"].includes(stageKeyOf(p));
export const canDelete = (p) => stageKeyOf(p) === "draft";

export const idOf = (p) => p?._id || p?.id;
export const webUrl = (url) => (/^https?:\/\//.test(url || "") ? url : "");
export const fileUrl = (url) => webUrl(url) || (/^\/uploads\//.test(url || "") ? url : "");
export const videosOf = (p) => {
  if (Array.isArray(p?.videos) && p.videos.length > 0) return p.videos;
  if (p?.video?.url) return [{ _id: "", title: p.video.originalName || "Site video", ...p.video }];
  return [];
};

export const DOC_KINDS = ["Project design document", "Monitoring report", "Land or ownership proof", "Permit or licence"];
export const DOC_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg";
export const PHOTO = "Site photo", PHOTO_TYPES = ".png,.jpg,.jpeg";
export const VIDEO_TYPES = ".mp4,.mov,.wmv,.avi,.flv,video/*";
export const FIRST_YEAR = 2014;

export const statusLabel = (s, stages) => {
  const key = currentKey(s);
  const match = Array.isArray(stages) ? stages.find((st) => st.key === key) : null;
  if (match?.name) return match.name;
  const fallback = STEPS.find(([k]) => k === key)?.[1];
  return fallback || key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
};

export const money = (amount, currency = "INR") => {
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount || 0); }
  catch { return `${currency} ${amount || 0}`; }
};
export const PAYMENT = { pending: "Not sent yet", submitted: "Sent, being checked", verified: "Confirmed", rejected: "Not accepted" };

export const years = (p) => [p?.fromYear, p?.toYear].filter(Boolean).join(" to ");
export const DOC_MB = 10, VIDEO_MB = 100, MAX_DOCS = 20, MAX_VIDEOS = 10;
export const tooBig = (file, mb) => file && file.size > mb * 1024 * 1024 && `${file.name} is over the ${mb} MB limit.`;
