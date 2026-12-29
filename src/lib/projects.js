const TYPES = [
  [/solar|photovolt/i, "solar"], [/wind/i, "wind"], [/water|hydro/i, "water"],
  [/biogas|biomass|biochar|waste/i, "bio"], [/forest|tree|plantation|mangrove|bamboo/i, "forest"],
];
// Low ground to high. The first colour is always dark enough for white text.
const LAND = {
  forest: ["#0c3b2e", "#1b5e3f", "#3c8a4e", "#7fb95a", "#cfe08a"],
  solar: ["#7d3209", "#bf5a14", "#ec9620", "#f8c43c", "#ffe998"],
  wind: ["#1b3c6b", "#386ba3", "#6da1ce", "#a9cee6", "#e9f4fb"],
  water: ["#053b47", "#0b6373", "#1f95a0", "#74c7c4", "#d3f0e6"],
  bio: ["#421f18", "#7a3520", "#b5562c", "#d98e4a", "#f0cf94"],
  land: ["#3b3a24", "#66653a", "#96924e", "#c9bc70", "#efe6b4"],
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
  }));
};

export const stageKeyOf = (p) => String(p?.currentStage || p?.status || "draft").toLowerCase();

export const stepOf = (p, stages) => {
  const list = Array.isArray(stages) && stages.length ? stages : normalizeStages();
  const key = stageKeyOf(p);
  const idx = list.findIndex((s) => s.key === key);
  return idx >= 0 ? idx + 1 : 1;
};

export const isRejected = (p) => p?.status === "rejected" || stageKeyOf(p) === "rejected";
export const isInactive = (p) => stageKeyOf(p) === "inactive";

const EDITABLE_STAGES = new Set(["draft", "submitted", "document_pending", "payment_pending", "rejected"]);
export const canEdit = (p) => EDITABLE_STAGES.has(stageKeyOf(p));

export const idOf = (p) => p?._id || p?.id;
export const webUrl = (url) => (/^https?:\/\//.test(url || "") ? url : "");
export const videosOf = (p) => {
  if (Array.isArray(p?.videos) && p.videos.length > 0) return p.videos;
  if (p?.video?.url) return [{ _id: "", title: p.video.originalName || "Site video", ...p.video }];
  return [];
};

export const DOC_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg";
export const PHOTO = "Site photo", PHOTO_TYPES = ".png,.jpg,.jpeg";
export const VIDEO_TYPES = ".mp4,.mov,.wmv,.avi,.flv,video/*";
export const FIRST_YEAR = 2014;

export const statusLabel = (s, stages) => {
  const key = String(s || "draft").toLowerCase();
  const match = Array.isArray(stages) ? stages.find((st) => st.key === key) : null;
  if (match?.name) return match.name;
  const fallback = STEPS.find(([k]) => k === key)?.[1];
  return fallback || key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
};

export const years = (p) => [p?.fromYear, p?.toYear].filter(Boolean).join(" to ");
export const DOC_MB = 10, VIDEO_MB = 100, MAX_DOCS = 20, MAX_VIDEOS = 10;
export const tooBig = (file, mb) => file && file.size > mb * 1024 * 1024 && `${file.name} is over the ${mb} MB limit.`;
