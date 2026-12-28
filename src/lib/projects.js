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

// The backend's six approval steps, in order (STEP_STATUS_MAP in its approvalController).
export const STEPS = [
  ["submitted", "Submitted", "You send the details and documents. CarbonTrace checks them."],
  ["approved_for_verification", "Cleared for verification", "The project goes public and is ready for an outside verifier."],
  ["verifier_assigned", "Verifier assigned", "A verifier takes it on."],
  ["under_audit", "Under audit", "The verifier checks the evidence."],
  ["vr_vs_submitted", "Verification report in", "The report is filed with the project."],
  ["approved", "Approved", "Credits can be issued to the project."],
];
// Status, not approvalStep: a reviewer can set the status directly, which leaves approvalStep behind.
export const stepOf = (p) => STEPS.findIndex(([k]) => k === p.status) + 1 || 1;
export const isRejected = (p) => p.status === "rejected";
// Once a project is cleared, what was reviewed shouldn't change under the reviewer.
export const canEdit = (p) => isRejected(p) || stepOf(p) === 1;
export const idOf = (p) => p._id || p.id; // the public list sends `id`, everything else `_id`
export const webUrl = (url) => (/^https?:\/\//.test(url || "") ? url : ""); // local-disk uploads have no address a browser can open
export const DOC_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg", VIDEO_TYPES = ".mp4,.mov,.wmv,.avi,.flv";
export const PHOTO = "Site photo", PHOTO_TYPES = ".png,.jpg,.jpeg"; // photos are stored as documents of this type
export const FIRST_YEAR = 2014; // the backend won't clear a project that starts earlier
export const statusLabel = (s) =>
  STEPS.find(([k]) => k === s)?.[1] || (s || "Submitted").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export const years = (p) => [p.fromYear, p.toYear].filter(Boolean).join(" to ");
export const DOC_MB = 10, VIDEO_MB = 100, MAX_DOCS = 20; // the module's default limits
export const tooBig = (file, mb) => file.size > mb * 1024 * 1024 && `${file.name} is over the ${mb} MB limit.`;
