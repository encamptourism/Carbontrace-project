import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useId } from "react";
import { useUser } from "@/lib/api";
import Terrain from "@/components/Terrain";
import { idOf, isInactive, isRejected, landOf, normalizeStages, PAYMENT, stageKeyOf, statusLabel, stepOf, webUrl, years } from "@/lib/projects";

export const Title = ({ children }) => <Head><title>{`${children} | CarbonTrace`}</title></Head>;

export const Status = ({ value, stages }) => {
  const v = String(value || "").toLowerCase();
  const tone = /reject|inactive/.test(v) ? "bad" : /approved|active|issued/.test(v) ? "good" : "";
  return <span className={`status ${tone}`}>{statusLabel(v, stages)}</span>;
};

export function ProjectCard({ p, href, showStatus, stages }) {
  const land = landOf(p.projectType);
  const stage = stageKeyOf(p);
  const trail = normalizeStages(stages).filter((s) => s.key !== "inactive"), at = stepOf(p, trail);
  return (
    <Link href={href} className="plot" style={{ "--deep": land[0], "--high": land[4] }}>
      <Terrain seed={p.projectCode || idOf(p)} colors={land} low="bottom" scale={0.8} />
      <div>
        <h3>{p.projectName}</h3>
        {p.location && <p>{p.location}</p>}
        <dl>
          <div><dt>{showStatus ? "Stage" : "Type"}</dt><dd>{showStatus ? <Status value={stage} stages={stages} /> : p.projectType}</dd></div>
          <div><dt>Runs</dt><dd>{years(p)}</dd></div>
          {!showStatus && <div><dt>Stage</dt><dd>{statusLabel(stage, stages)}</dd></div>}
        </dl>
        {showStatus && at > 0 && <div className="trail" role="img" aria-label={`Step ${at} of ${trail.length}`}>{trail.map((s, i) => <i key={s.key} className={i < at ? "on" : ""} />)}</div>}
      </div>
    </Link>
  );
}

export const Plots = ({ children }) => <div className="plots">{children}</div>;
export const PlotsLoading = () => <div className="plots" role="status" aria-label="Loading projects">{[0, 1, 2].map((i) => <div key={i} className="plot ghost" />)}</div>;

export const Note = ({ title, children, tone = "" }) => (
  <div className={`note ${tone}`} role={tone === "bad" ? "alert" : undefined}>{title && <h2>{title}</h2>}{children}</div>
);
export function Problem({ error, retry }) {
  const { asPath } = useRouter();
  return (
    <Note tone="bad" title="This didn't load">
      <p>{error.message}</p>
      {error.status === 401 ? <Link className="btn" href={{ pathname: "/login", query: { next: asPath } }}>Log in</Link> : retry && <button className="btn" onClick={retry}>Try again</button>}
    </Note>
  );
}

export function Field({ label, hint, as: Tag = "input", children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}{!props.required && <small> optional</small>}</label>
      <Tag id={id} aria-describedby={hint ? `${id}h` : undefined} {...props}>{children}</Tag>
      {hint && <p id={`${id}h`}>{hint}</p>}
    </div>
  );
}

export function Facts({ p }) {
  const rows = [
    ["Project ID", p.projectCode],
    ["Type", p.projectType],
    ["Program", p.programType],
    ["Group", p.projectGroup?.name],
    ["Location", p.location],
    ["Map", webUrl(p.mapUrl) && <a href={p.mapUrl} target="_blank" rel="noopener noreferrer">Open the map</a>],
    ["Period", years(p)],
    ["Payment", PAYMENT[p.payment?.status]],
    ["Verifier", p.verifier?.organization || p.verifier?.name],
    ["Credits issued", p.issuance?.netIssuedUnits > 0 && p.issuance.netIssuedUnits.toLocaleString("en-IN")],
  ];
  return <dl className="facts">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

export function Banner({ p }) {
  return (
    <header className="banner">
      <Terrain seed={p.projectCode || p._id} colors={landOf(p.projectType)} low="left" scale={1.3} />
      <div className="wrap"><h1>{p.projectName}</h1>{p.location && <p>{p.location}</p>}</div>
    </header>
  );
}

// Dynamic climb drawing that scales automatically to any number of configured workflow stages.
function buildCoords(count) {
  const n = Math.max(2, count);
  const Y = Array.from({ length: n }, (_, i) => Math.round(88 - (i / (n - 1)) * 78));
  const X = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 100);
  return { X, Y };
}

const buildRidge = (X, Y, last) => Y.slice(0, last).reduce((d, y, i) => {
  if (!i) return `M0 94C4 93 5 ${y} ${X[0]} ${y}`;
  const m = (X[i - 1] + X[i]) / 2;
  return `${d}C${m} ${Y[i - 1] + 5} ${m} ${y - 6} ${X[i]} ${y}`;
}, "");

export function Climb({ step, stages }) {
  // Inactive isn't a place a project climbs to, so it's left off the hill.
  const list = normalizeStages(stages).filter((s) => s.key !== "inactive");
  const count = list.length;
  const { X, Y } = buildCoords(count);
  const at = step ? Math.min(count, Math.max(1, step)) : count;
  return (
    <div className={`climb${step ? " tracking" : ""}`}>
      <div className="ridge" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="ground" d={`${buildRidge(X, Y, count)}C96 5 98 14 100 12V100H0Z`} />
          <path className="walked" d={step ? `${buildRidge(X, Y, at)}V100H0Z` : `${buildRidge(X, Y, count)}C96 5 98 14 100 12V100H0Z`} />
          <path className="line" d={step ? buildRidge(X, Y, at) : `${buildRidge(X, Y, count)}C96 5 98 14 100 12`} />
        </svg>
        {Y.map((y, i) => <i key={list[i].key} className={i + 1 < at || !step ? "done" : i + 1 === at ? "now" : ""} style={{ left: `${X[i]}%`, top: `${y}%` }} />)}
      </div>
      <ol style={{ "--steps": count }}>
        {list.map((s, i) => (
          <li key={s.key} className={!step ? "" : i + 1 < at ? "done" : i + 1 === at ? "now" : "ahead"} aria-current={step && i + 1 === at ? "step" : undefined}>
            <strong>{s.name}{step && i + 1 < at && <span className="sr"> (done)</span>}</strong>
            <span>{s.description}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export const Progress = ({ p, stages }) =>
  isRejected(p)
    ? <Note tone="bad" title="Not approved"><p>The review team turned this project down.</p></Note>
    : isInactive(p) ? <Note title="This project is inactive"><p>It has been paused or closed, so it isn&apos;t moving through the stages.</p></Note>
    : stepOf(p, stages) > 0 && <Climb step={stepOf(p, stages)} stages={stages} />;

// Signed-in pages: sends visitors to log in and brings them back afterwards.
export function Private({ children }) {
  const { user } = useUser();
  const router = useRouter();
  useEffect(() => {
    if (user === null && router.isReady) router.replace({ pathname: "/login", query: { next: router.asPath } });
  }, [user, router]);
  return user ? children : <p className="wrap pad" role="status">Checking your account</p>;
}
