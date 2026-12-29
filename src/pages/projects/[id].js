import Link from "next/link";
import { useRouter } from "next/router";
import { useApi } from "@/lib/api";
import { Facts, Note, Problem, ProjectBanner, Title } from "@/components/ui";
import { fileUrl, stageKeyOf, statusLabel, videosOf } from "@/lib/projects";

export default function Project() {
  const { id } = useRouter().query;
  const badLink = id && !/^[a-f\d]{24}$/i.test(id);
  const { data, error, reload } = useApi(id && !badLink ? `/frontend/projects/${id}` : null);
  const p = data?.data;
  if (badLink || error?.status === 404) return <div className="wrap page"><Title>Not found</Title><Note title="There's no project here"><p>It may still be in review, or the link is wrong.</p><Link href="/" className="btn">All projects</Link></Note></div>;
  if (error) return <div className="wrap page"><Problem error={error} retry={reload} /></div>;
  if (!p) return <p className="wrap page" role="status">Loading project</p>;
  const films = videosOf(p).filter((v) => fileUrl(v.url));
  return (
    <>
      <Title>{p.projectName}</Title>
      <ProjectBanner p={p} className="cover">
        <div>
          <h1>{p.projectName}</h1>
          {p.location && <p>{p.location}</p>}
          <p className="approved">{stageKeyOf(p) === "active" ? "Approved by CarbonTrace, now active" : `${statusLabel(stageKeyOf(p))} by CarbonTrace`}</p>
        </div>
      </ProjectBanner>
      <div className="wrap public">
        <section className="prose"><h2>About this project</h2><p>{p.description}</p></section>
        <aside><h2>On record</h2><Facts p={p} /></aside>
        {films.length > 0 && (
          <section className="on-site">
            <h2>Video from the site</h2>
            <div className="films">
              {films.map((v) => <figure key={v._id || v.url}><video className="film" src={v.url} controls preload="metadata" />{v.title && v.title !== v.originalName && <figcaption>{v.title}</figcaption>}</figure>)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
