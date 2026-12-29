import Link from "next/link";
import { useRouter } from "next/router";
import { useApi } from "@/lib/api";
import Photo from "@/components/Photo";
import { photoFor } from "@/lib/photos";
import { KINDS, STEPS } from "@/lib/projects";
import { Banner, Note, Problem, Register, Loading, Title } from "@/components/ui";

const Steps = ({ from, to }) => <ol start={from + 1}>{STEPS.slice(from, to).map(([key, name, text]) => <li key={key}><strong>{name}</strong><p>{text}</p></li>)}</ol>;

export default function Registry() {
  const { isReady, query, push } = useRouter();
  const { keyword = "", projectType = "", page = "1" } = query;
  const to = (q) => ({ pathname: "/", query: Object.fromEntries(Object.entries({ keyword, projectType, ...q }).filter(([, v]) => v)), hash: "register" });
  const qs = new URLSearchParams({ page, limit: "12", ...(keyword && { keyword }), ...(projectType && { projectType }) });
  const list = useApi(isReady ? `/frontend/projects?${qs}` : null);
  const types = useApi(isReady ? "/frontend/projects/types" : null);
  const rows = list.data?.data || [];
  const { total = rows.length, pages = 1 } = list.data?.pagination || {};
  const filtered = keyword || projectType;

  return (
    <>
      <Title>Projects</Title>
      <Banner photo="khasi" className="hero">
        <h1>Every carbon project we&apos;ve checked, in one place</h1>
        <form role="search" onSubmit={(e) => { e.preventDefault(); push(to({ keyword: new FormData(e.currentTarget).get("keyword").trim() })); }}>
          <input key={keyword} name="keyword" type="search" defaultValue={keyword} aria-label="Search projects" placeholder="Project name, place or ID" />
          <button className="btn">Search</button>
        </form>
        <p className="hero-place">East Khasi Hills, Meghalaya</p>
      </Banner>

      <section className="registry" id="register"><div className="wrap">
        <div className="registry-head">
          <h2>{keyword ? <>Results for “{keyword}”</> : "Registered projects"}{list.data && <small>{total}</small>}</h2>
          {types.data?.data?.length > 1 && (
            <div className="filters" role="group" aria-label="Project type">
              {["", ...types.data.data].map((t) => <Link key={t} href={to({ projectType: t })} scroll={false} aria-current={t === projectType ? "true" : undefined}>{t || "All"}</Link>)}
            </div>
          )}
        </div>
        {list.error ? <Problem error={list.error} retry={list.reload} />
          : !list.data ? <Loading />
          : rows.length === 0 ? (
            <Note title={filtered ? "No projects match that" : "No projects are listed yet"}>
              <p>{filtered ? "Try a shorter name, or look through every type." : "A project appears here as soon as CarbonTrace approves it."}</p>
              {filtered ? <Link href="/" className="btn">Show all projects</Link> : <Link href="/account/new" className="btn">Add the first one</Link>}
            </Note>
          ) : (
            <>
              <Register rows={rows} />
              {pages > 1 && (
                <nav className="pager" aria-label="Pages">
                  {page > 1 && <Link className="btn" href={to({ page: page - 1 })}>Previous</Link>}
                  <span>Page {page} of {pages}</span>
                  {page < pages && <Link className="btn" href={to({ page: +page + 1 })}>Next</Link>}
                </nav>
              )}
            </>
          )}
      </div></section>

      <section className="start">
        <h2 className="wrap">What are you working on?</h2>
        <div className="kinds-wall">
          {[...KINDS, "Other"].map((k) => (
            <Link key={k} href={`/account/new?type=${k === "Other" ? "" : k}`}>
              <span className="backdrop"><Photo id={photoFor(k)} /></span>
              <strong>{k === "Other" ? "Something else" : k}</strong><span className="go">Add a project</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="how">
        <h2 className="sr">How a project gets on the register</h2>
        <div className="yours"><h3>Four steps from you</h3><Steps from={0} to={4} /></div>
        <div className="ours"><h3>Then three from us</h3><Steps from={4} to={7} /></div>
      </section>
    </>
  );
}
