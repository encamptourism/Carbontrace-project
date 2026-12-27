import Link from "next/link";
import { useRouter } from "next/router";
import { useApi } from "@/lib/api";
import Terrain from "@/components/Terrain";
import { idOf, landOf, WORLD } from "@/lib/projects";
import { Climb, Note, Plots, PlotsLoading, Problem, ProjectCard, Title } from "@/components/ui";

const KINDS = [
  ["Forestry", "Planting, restoring or protecting trees, bamboo and mangroves."],
  ["Solar", "Panels on rooftops, open ground or canals."],
  ["Wind", "Turbines feeding a grid or a single village."],
  ["Water", "Spring recharge, conservation and small hydro."],
  ["Biogas", "Digesters that turn dung and crop waste into fuel."],
];

export default function Registry() {
  const { isReady, query, push } = useRouter();
  const { keyword = "", projectType = "", page = "1" } = query;
  const to = (q) => ({ pathname: "/", query: Object.fromEntries(Object.entries({ keyword, projectType, ...q }).filter(([, v]) => v)) });
  const qs = new URLSearchParams({ page, limit: "12", ...(keyword && { keyword }), ...(projectType && { projectType }) });
  const list = useApi(isReady ? `/frontend/projects?${qs}` : null);
  const types = useApi(isReady ? "/frontend/projects/types" : null);
  const rows = list.data?.data || [];
  const { total = rows.length, pages = 1 } = list.data?.pagination || {};
  const filtered = keyword || projectType;

  return (
    <>
      <Title>Projects</Title>
      <header className="hero">
        <Terrain seed="carbontrace-9" colors={WORLD} low="left" scale={1.7} build />
        <div className="wrap">
          <h1>Every carbon credit starts on real ground</h1>
          <p>Look up a project to see where it is, what it does and how long it runs.</p>
          <form role="search" onSubmit={(e) => { e.preventDefault(); push(to({ keyword: new FormData(e.currentTarget).get("keyword").trim() })); }}>
            <input key={keyword} name="keyword" type="search" defaultValue={keyword} aria-label="Search projects" placeholder="Name, place or ID" />
            <button className="btn primary">Search</button>
          </form>
        </div>
      </header>

      <section className="wrap pad list">
        {types.data?.data?.length > 0 && (
          <div className="filters" role="group" aria-label="Project type">
            {["", ...types.data.data].map((t) => <Link key={t} href={to({ projectType: t })} aria-current={t === projectType ? "true" : undefined}>{t || "All types"}</Link>)}
          </div>
        )}
        {list.error ? <Problem error={list.error} retry={list.reload} />
          : !list.data ? <PlotsLoading />
          : rows.length === 0 ? (
            <Note title={filtered ? "No projects match that" : "No approved projects yet"}>
              <p>{filtered ? "Try a shorter name, or look through every type." : "Projects appear here once CarbonTrace clears them for verification."}</p>
              {filtered ? <Link href="/" className="btn">Show all projects</Link> : <Link href="/account/new" className="btn primary">Add a project</Link>}
            </Note>
          ) : (
            <>
              <h2 className="count">{total} {total === 1 ? "project" : "projects"}{keyword && <> for “{keyword}”</>}</h2>
              <Plots>{rows.map((p) => <ProjectCard key={idOf(p)} p={p} href={`/projects/${idOf(p)}`} />)}</Plots>
              {pages > 1 && (
                <nav className="pager" aria-label="Pages">
                  {page > 1 && <Link className="btn" href={to({ page: page - 1 })}>Previous</Link>}
                  <span>Page {page} of {pages}</span>
                  {page < pages && <Link className="btn" href={to({ page: +page + 1 })}>Next</Link>}
                </nav>
              )}
            </>
          )}
      </section>

      <section className="wrap kinds">
        <h2>Start a project of your own</h2>
        <p className="lead">Pick the closest type. You can change it on the form.</p>
        <div>
          {KINDS.map(([kind, about]) => (
            <Link key={kind} href={`/account/new?type=${kind}`}>
              <Terrain seed={`${kind}-land`} colors={landOf(kind)} low="bottom" />
              <span><strong>{kind}</strong>{about}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="path">
        <div className="wrap"><h2>From submitted to approved</h2><Climb /></div>
      </section>
    </>
  );
}
