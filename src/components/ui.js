import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useId } from "react";
import { useUser } from "@/lib/api";
import Terrain from "@/components/Terrain";
import { idOf, isRejected, landOf, statusLabel, stepOf, STEPS, webUrl, years } from "@/lib/projects";

export const Title = ({ children }) => <Head><title>{`${children} | CarbonTrace`}</title></Head>;

export const Status = ({ value }) => <span className={`status ${/reject/.test(value) ? "bad" : /approved$|issued/.test(value) ? "good" : ""}`}>{statusLabel(value)}</span>;

export function ProjectCard({ p, href, showStatus }) {
  const land = landOf(p.projectType);
  return (
    <Link href={href} className="plot" style={{ "--deep": land[0], "--high": land[4] }}>
      <Terrain seed={p.projectCode || idOf(p)} colors={land} low="bottom" scale={0.8} />
      <div>
        <h3>{p.projectName}</h3>
        {p.location && <p>{p.location}</p>}
        <dl>
          <div><dt>{showStatus ? "Status" : "Type"}</dt><dd>{showStatus ? <Status value={p.status} /> : p.projectType}</dd></div>
          <div><dt>Runs</dt><dd>{years(p)}</dd></div>
          {!showStatus && <div><dt>Stage</dt><dd>{p.status === "approved" ? "Approved" : "In verification"}</dd></div>}
        </dl>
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
  const rows = [["Project ID", p.projectCode], ["Type", p.projectType], ["Program", p.programType], ["Group", p.projectGroup?.name], ["Location", p.location], ["Map", webUrl(p.mapUrl) && <a href={p.mapUrl} target="_blank" rel="noopener noreferrer">Open the map</a>], ["Period", years(p)],
    ["Verifier", p.verifier?.organization || p.verifier?.name], ["Credits issued", p.issuance?.netIssuedUnits > 0 && p.issuance.netIssuedUnits.toLocaleString("en-IN")]];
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

// The review as a climb. Station heights are percentages of the drawing.
const Y = [86, 73, 62, 44, 29, 9];
const X = Y.map((_, i) => ((i + 0.5) / 6) * 100);
const ridge = (last) => Y.slice(0, last).reduce((d, y, i) => {
  if (!i) return `M0 94C4 93 5 ${y} ${X[0]} ${y}`;
  const m = (X[i - 1] + X[i]) / 2;
  return `${d}C${m} ${Y[i - 1] + 5} ${m} ${y - 6} ${X[i]} ${y}`;
}, "");
export function Climb({ step }) {
  const at = step ? Math.min(6, Math.max(1, step)) : 6;
  return (
    <div className={`climb${step ? " tracking" : ""}`}>
      <div className="ridge" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="ground" d={`${ridge(6)}C96 5 98 14 100 12V100H0Z`} />
          <path className="walked" d={step ? `${ridge(at)}V100H0Z` : `${ridge(6)}C96 5 98 14 100 12V100H0Z`} />
          <path className="line" d={step ? ridge(at) : `${ridge(6)}C96 5 98 14 100 12`} />
        </svg>
        {Y.map((y, i) => <i key={i} className={i + 1 < at || !step ? "done" : i + 1 === at ? "now" : ""} style={{ left: `${X[i]}%`, top: `${y}%` }} />)}
      </div>
      <ol>
        {STEPS.map(([key, label, about], i) => (
          <li key={key} className={!step ? "" : i + 1 < at ? "done" : i + 1 === at ? "now" : "ahead"} aria-current={step && i + 1 === at ? "step" : undefined}>
            <strong>{label}{step && i + 1 < at && <span className="sr"> (done)</span>}</strong><span>{about}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
export const Progress = ({ p }) =>
  isRejected(p) ? <Note tone="bad" title="Not approved"><p>The review team turned this project down.</p></Note> : <Climb step={stepOf(p)} />;

// Signed-in pages: sends visitors to log in and brings them back afterwards.
export function Private({ children }) {
  const { user } = useUser();
  const router = useRouter();
  useEffect(() => {
    if (user === null && router.isReady) router.replace({ pathname: "/login", query: { next: router.asPath } });
  }, [user, router]);
  return user ? children : <p className="wrap pad" role="status">Checking your account</p>;
}
