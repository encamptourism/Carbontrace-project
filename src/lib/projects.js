const TYPES = [
  [/solar|photovolt/i, "solar"], [/wind/i, "wind"], [/water|hydro/i, "water"],
  [/biogas|biomass|biochar|waste/i, "bio"], [/forest|tree|plantation|mangrove|bamboo/i, "forest"],
];
export const landOf = (type) => TYPES.find(([re]) => re.test(type || ""))?.[1] || "land";
export const KINDS = ["Forestry", "Solar", "Wind", "Water", "Biogas"];

// Fallback 8 default stages matching backend stageService.DEFAULT_STAGES.
// Live pages prefer stages loaded from /api/v1/project-onboarding/stages so admin-inserted stages appear automatically.
export const STEPS = [
  ["draft", "Draft", "Fill in the details. Save and come back as often as you like."],
  ["submitted", "Submit", "Send it to CarbonTrace when the details are right."],
  ["document_pending", "Document Pending", "Add project papers, site photos and videos of the site."],
  ["payment_pending", "Payment Pending", "Pay the onboarding fee and send the transaction number."],
  ["processing", "Processing", "We check the papers, the videos and the payment."],
  ["approved", "Approved", "The project passes and becomes public in this registry."],
  ["active", "Active", "Carbon credits can be created and retired against it."],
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

// What the owner sees in each built-in stage: [heading, message, line for the list]. Stages an admin adds use their own name and description.
const COPY = {
  draft: ["Check your draft, then submit it", "Only you can see it, and you can still change every detail.", "Finish the details and submit it"],
  submitted: ["We have your project", "Next come your documents and a video of the site.", "Move on to the documents"],
  document_pending: ["Add your documents and a site video", "They show that the project is real, where it is and who runs it.", "Add documents and a site video"],
  payment_pending: ["Pay the onboarding fee", "Make the payment, then send us the transaction number.", "Pay the onboarding fee"],
  paid: ["We're checking your payment", "Nothing more is needed from you. We'll move the project on once it's confirmed.", "Payment is being checked"],
  processing: ["CarbonTrace is reviewing your project", "We're going through the documents, the videos and the payment. We'll email you when it's approved.", "In review with CarbonTrace"],
  approved: ["Your project is approved", "Anyone can now find it in the public registry.", "Approved and public"],
  active: ["Your project is active", "Carbon credits can now be created and retired against it.", "Active and public"],
  inactive: ["This project is inactive", "It has been paused or closed. Ask CarbonTrace if you think that's wrong.", "Paused or closed"],
  rejected: ["This project wasn't approved", "Read the reviewer's note below, or ask CarbonTrace what to do next.", "Not approved"],
};
// turn: "you" (the owner has something to do), "us" (CarbonTrace has it), "done" or "off".
export function ownerView(p, stages) {
  const key = isRejected(p) ? "rejected" : stageKeyOf(p);
  const paid = key === "payment_pending" && ["submitted", "verified"].includes(p.payment?.status);
  const own = stages?.find((s) => s.key === key);
  const copy = COPY[paid ? "paid" : key] || [own?.name || statusLabel(key), own?.description || "", own?.description || "Open it to see what's next"];
  const turn = ["inactive", "rejected"].includes(key) ? "off" : ["approved", "active"].includes(key) ? "done" : !paid && canEdit(p, stages) ? "you" : "us";
  return { title: copy[0], text: copy[1], line: copy[2], turn };
}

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
