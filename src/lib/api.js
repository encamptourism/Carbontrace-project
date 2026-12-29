import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ownerMayEnter } from "./projects";

// `path` is relative to /api/v1. Auth is the backend's httpOnly session cookie, so no token is kept in JS.
export async function api(path, { method = "GET", body, signal } = {}) {
  const form = body instanceof FormData;
  const res = await fetch(`/api/v1${path}`, {
    method,
    signal,
    headers: body && !form ? { "Content-Type": "application/json" } : undefined,
    body: body && !form ? JSON.stringify(body) : body,
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && /authorization header missing/i.test(json.message)) json.message = "You've been logged out. Log in and try again.";
  if (!res.ok || json.success === false) {
    throw Object.assign(new Error(json.message || `Something went wrong (${res.status}). Please try again.`), { status: res.status });
  }
  return json;
}

export const login = async (email, password) => (await api("/frontend/auth/login", { method: "POST", body: { email, password } })).user;

// Not /frontend/auth/logout: that one refuses an expired session instead of clearing it.
export const logout = () => api("/logout", { method: "POST" });

// Moves a project to a stage. "Submitted" is only a doorway: the project goes straight on to the next
// stage when the owner is allowed there, so nobody has to press a second button to start uploading.
export async function moveStage(id, stage, stageData) {
  const at = `/project-onboarding/projects/${id}`;
  if (stage) await api(`${at}/stage`, { method: "PATCH", body: { stage, ...(stageData && { stageData }) } });
  if (stage && stage !== "submitted") return;
  const { nextStage, validation } = (await api(`${at}/stage-checklist`)).data;
  if (validation?.ok && ownerMayEnter(nextStage)) await api(`${at}/stage`, { method: "PATCH", body: { stage: nextStage.key } });
}

// Pass null to skip the request.
export function useApi(path) {
  const [state, setState] = useState({});
  const [tick, setTick] = useState(0);
  const key = path && `${path}#${tick}`;
  useEffect(() => {
    if (!key) return;
    const ctl = new AbortController();
    api(path, { signal: ctl.signal })
      .then((data) => setState({ key, data }))
      .catch((error) => { if (!ctl.signal.aborted) setState({ key, error }); });
    return () => ctl.abort();
  }, [key, path]);
  const fresh = state.key === key;
  return { data: fresh ? state.data : undefined, error: fresh ? state.error : undefined, loading: Boolean(key) && !fresh, reload: useCallback(() => setTick((t) => t + 1), []) };
}

// user: undefined while checking, null when signed out
export const UserContext = createContext({ user: undefined, setUser: () => {} });
export const useUser = () => useContext(UserContext);

// Only ever return to a page on this site.
export const safeNext = (next) => (typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/account");
