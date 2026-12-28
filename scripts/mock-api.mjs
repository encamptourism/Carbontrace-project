// In-memory stand-in for the CarbonTrace backend: npm run mock, then API_URL=http://localhost:4010 npm run dev
// Log in with dev@example.com / password123.
import http from "node:http";

const id = () => Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
const groups = [{ _id: id(), name: "Assam hill projects", status: "active" }];
const make = (projectName, projectType, location, fromYear, toYear, description, extra) => ({
  _id: id(), projectCode: `PRJ-2026-${100000 + Math.floor(Math.random() * 899999)}`, projectName, projectType, programType: "RoU",
  projectGroup: groups[0], location, fromYear, toYear, description, status: "submitted", approvalStep: 1, documents: [], ...extra,
});
const ok = { status: "approved", approvalStep: 6 };
const projects = [
  make("Terrace bamboo restoration", "Forestry", "Dima Hasao, Assam", 2024, 2034, "Sample project. Bamboo is replanted on abandoned terraces.", ok),
  make("Market yard biogas", "Biogas", "Vadodara, Gujarat", 2023, 2030, "Sample project.", ok),
  make("Canal-top solar", "Solar", "Mehsana, Gujarat", 2022, 2032, "Sample project.", ok),
  make("Ridge wind farm", "Wind", "Theni, Tamil Nadu", 2021, 2031, "Sample project.", ok),
  make("Spring recharge", "Water", "Ri Bhoi, Meghalaya", 2025, 2030, "Sample project.", ok),
  make("Village cookstove programme with a rather long name to wrap", "Cookstoves", "Kohima, Nagaland", 2025, 2029, "Sample project.", ok),
  make("River island mangroves", "Forestry", "Majuli, Assam", 2026, 2036, "Sample project.", { status: "under_audit", approvalStep: 4 }),
];

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks), url = new URL(req.url, "http://x"), type = req.headers["content-type"] || "";
  const body = type.includes("json") && raw.length ? JSON.parse(raw) : type.includes("urlencoded") ? Object.fromEntries(new URLSearchParams(raw.toString())) : {};
  const send = (status, json, headers = {}) => { res.writeHead(status, { "Content-Type": "application/json", ...headers }); res.end(JSON.stringify(json)); };
  const page = (data) => {
    const p = +url.searchParams.get("page") || 1, limit = +url.searchParams.get("limit") || 10;
    send(200, { success: true, data: data.slice((p - 1) * limit, p * limit), pagination: { page: p, limit, total: data.length, pages: Math.ceil(data.length / limit) } });
  };
  const authed = /session=mock/.test(req.headers.cookie || "");
  const at = `${req.method} ${url.pathname.replace("/api/v1", "")}`;
  const session = { "Set-Cookie": "session=mock; HttpOnly; Path=/" };
  const valid = (body.email || body.username) === "dev@example.com" && body.password === "password123";
  const approved = projects.filter((p) => p.status === "approved");
  let m;

  if (at === "POST /logout") return send(200, { success: true }, { "Set-Cookie": "session=; Path=/; Max-Age=0" });
  const open = /^\/api\/v1\/frontend\/(projects|auth\/(?!me|logout))/.test(url.pathname);
  if (!authed && !open) return send(401, { message: "Authorization header missing" });

  if (at === "POST /frontend/auth/login") return valid ? send(200, { success: true, token: "jwt", user: {} }, session) : send(401, { success: false, message: "Invalid credentials" });
  if (at === "GET /frontend/auth/me") return send(200, { success: true, user: { _id: "u1", name: "Dev", email: "dev@example.com", role: "user" } });
  if (at === "POST /frontend/auth/signup") return body.name && body.email && body.password && body.location ? send(201, { success: true, emailSent: true, data: {} }) : send(400, { success: false, message: "name, email, password, and location are required" });
  if (/^GET \/frontend\/auth\/activate\/bad/.test(at)) return send(400, { success: false, message: "Invalid or expired token" });
  if (/^(POST|GET) \/frontend\/auth\//.test(at)) return send(200, { success: true, message: "ok" });
  if (at === "GET /frontend/projects/types") return send(200, { success: true, data: [...new Set(approved.map((p) => p.projectType))] });
  if (at === "GET /frontend/projects") {
    const q = (url.searchParams.get("keyword") || "").toLowerCase(), t = url.searchParams.get("projectType");
    return page(approved.filter((p) => (!t || p.projectType === t) && `${p.projectName} ${p.location} ${p.projectCode}`.toLowerCase().includes(q)).map(({ _id, ...p }) => ({ id: _id, ...p })));
  }
  if ((m = at.match(/^GET \/frontend\/projects\/(\w+)$/))) { const p = approved.find((x) => x._id === m[1]); return p ? send(200, { success: true, data: p }) : send(404, { success: false, message: "Project not found" }); }
  if (at === "GET /project-onboarding/projects") return page(projects);
  if ((m = at.match(/^(GET|PUT|DELETE) \/project-onboarding\/projects\/(\w+)$/))) {
    const i = projects.findIndex((x) => x._id === m[2]);
    if (i < 0) return send(404, { success: false, message: "Project not found" });
    if (m[1] === "PUT") Object.assign(projects[i], body, { projectGroup: groups.find((g) => g._id === body.projectGroup) });
    return send(200, { success: true, data: m[1] === "DELETE" ? projects.splice(i, 1)[0] : projects[i] });
  }
  if ((m = at.match(/^DELETE \/project-onboarding\/projects\/(\w+)\/documents\/(\w+)$/))) {
    const p = projects.find((x) => x._id === m[1]);
    p.documents = p.documents.filter((d) => d._id !== m[2]);
    return send(200, { success: true, data: p });
  }
  if (at === "GET /project-onboarding/project-groups") return page(groups);
  if (at === "POST /project-onboarding/project-groups") { const g = { _id: id(), name: body.name, status: "active" }; groups.push(g); return send(201, { success: true, data: g }); }
  if (at === "POST /project-onboarding/projects") {
    const missing = ["projectName", "projectGroup", "projectType", "fromYear", "toYear", "location", "description"].filter((k) => !body[k]);
    if (missing.length) return send(400, { success: false, message: `Missing ${missing.join(", ")}` });
    const p = make(body.projectName, body.projectType, body.location, body.fromYear, body.toYear, body.description, { mapUrl: body.mapUrl, projectGroup: groups.find((g) => g._id === body.projectGroup) });
    projects.unshift(p);
    return send(201, { success: true, data: { ...p, projectGroup: body.projectGroup } });
  }
  if ((m = at.match(/^POST \/project-onboarding\/projects\/(\w+)\/(documents|video)$/))) {
    const p = projects.find((x) => x._id === m[1]), text = raw.toString("latin1");
    const file = { _id: id(), key: id(), url: "/files/x", originalName: text.match(/filename="([^"]*)"/)?.[1], documentType: text.match(/name="documentType"\r\n\r\n([^\r]*)/)?.[1] };
    if (!file.originalName) return send(400, { success: false, message: "No file received" });
    if (m[2] === "video") p.video = file; else p.documents.push(file);
    return send(200, { success: true, data: file });
  }
  send(404, { success: false, message: `No route: ${at}` });
});
const port = process.env.PORT || 4010;
server.listen(port, () => console.log(`Mock API on http://localhost:${port}`));
