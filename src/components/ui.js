import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useId } from "react";
import { useUser } from "@/lib/api";
import Photo, { Credit } from "@/components/Photo";
import { photoFor } from "@/lib/photos";
import { fileUrl, idOf, isRejected, normalizeStages, PAYMENT, PHOTO, stageKeyOf, stepOf, webUrl, years } from "@/lib/projects";

export const Title = ({ children }) => <Head><title>{`${children} | CarbonTrace`}</title></Head>;

// An owner's own site photo wins over the library.
const own = (p) => p.documents?.find((d) => d.documentType === PHOTO && fileUrl(d.url) && /\.(png|jpe?g)$/i.test(d.originalName || d.url))?.url;
export const ProjectPhoto = ({ p, nth, sizes }) => <Photo src={own(p)} id={photoFor(p.projectType, idOf(p), nth)} sizes={sizes} />;

export const Register = ({ rows }) => (
  <ul className="tiles">
    {rows.map((p, i) => (
      <li key={idOf(p)}>
        {/* step on when an earlier tile already has this photo */}
        <ProjectPhoto p={p} nth={rows.slice(0, i).filter((q) => photoFor(q.projectType, idOf(q)) === photoFor(p.projectType, idOf(p))).length} sizes="(max-width: 860px) 100vw, 60vw" />
        <div>
          <p>{p.projectType}, {years(p)}</p>
          <h3><Link href={`/projects/${idOf(p)}`}>{p.projectName}</Link></h3>
          <p>{p.location}</p>
        </div>
      </li>
    ))}
  </ul>
);
export const Loading = () => <p className="loading" role="status">Loading projects</p>;
export const Banner = ({ photo, src, children, className = "" }) => <header className={`banner ${className}`}><div className="backdrop"><Photo id={photo} src={src} priority /></div><div className="wrap">{children}</div></header>;
export const ProjectBanner = ({ p, children, ...props }) => <Banner photo={photoFor(p.projectType, idOf(p))} src={own(p)} {...props}>{children}{!own(p) && <Credit id={photoFor(p.projectType, idOf(p))} />}</Banner>;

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

export function Facts({ p, brief }) {
  const rows = [
    ["Project ID", p.projectCode],
    !brief && ["Type", p.projectType],
    ["Program", p.programType],
    ["Group", p.projectGroup?.name],
    !brief && ["Location", p.location],
    ["Map", webUrl(p.mapUrl) && <a href={p.mapUrl} target="_blank" rel="noopener noreferrer">Open the map</a>],
    ["Period", years(p)],
    ["Payment", PAYMENT[p.payment?.status]],
    ["Verifier", p.verifier?.organization || p.verifier?.name],
    ["Credits issued", p.issuance?.netIssuedUnits > 0 && p.issuance.netIssuedUnits.toLocaleString("en-IN")],
  ];
  return <dl className="facts">{rows.filter((r) => r && r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

// Where a project is. On phones only the current and next stage show, with a count.
export function Tracker({ p, stages }) {
  const list = normalizeStages(stages).filter((s) => s.key !== "inactive");
  const at = stepOf(p, list);
  if (!at || isRejected(p)) return null;
  return (
    <nav className="tracker" aria-label="Project stages">
      <p>Stage {at} of {list.length}</p>
      <ol>
        {list.map((s, i) => (
          <li key={s.key} className={i + 1 < at || (at === list.length && i + 1 === at) ? "done" : i + 1 === at ? "now" : "ahead"} aria-current={i + 1 === at ? "step" : undefined}>
            <strong>{s.name}</strong>{i + 1 < at && <span className="sr"> (done)</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Signed-in pages: sends visitors to log in and brings them back afterwards.
export function Private({ children }) {
  const { user } = useUser();
  const router = useRouter();
  useEffect(() => {
    if (user === null && router.isReady) router.replace({ pathname: "/login", query: { next: router.asPath } });
  }, [user, router]);
  return user ? children : <p className="wrap page" role="status">Checking your account</p>;
}
