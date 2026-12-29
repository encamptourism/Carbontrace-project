import Link from "next/link";
import { useRouter } from "next/router";
import { useApi } from "@/lib/api";
import { Banner, Facts, Note, Problem, Progress, Title } from "@/components/ui";
import { videosOf, fileUrl } from "@/lib/projects";

export default function Project() {
  const { id } = useRouter().query;
  const badLink = id && !/^[a-f\d]{24}$/i.test(id);
  const { data, error, reload } = useApi(id && !badLink ? `/frontend/projects/${id}` : null);
  const p = data?.data;
  if (badLink || error?.status === 404) return <div className="wrap pad"><Title>Not found</Title><Note title="No project here"><p>It may still be in review, or the link is wrong.</p><Link href="/" className="btn">All projects</Link></Note></div>;
  if (error) return <div className="wrap pad"><Problem error={error} retry={reload} /></div>;
  if (!p) return <p className="wrap pad" role="status">Loading project</p>;
  const films = videosOf(p).filter((v) => fileUrl(v.url));
  return (
    <>
      <Title>{p.projectName}</Title>
      <Banner p={p} />
      <div className="wrap pad">
        <Progress p={p} />
        <div className="split">
          <div>
            <section className="prose"><h2>About this project</h2><p>{p.description}</p></section>
            {films.length > 0 && (
              <section>
                <h2>On site</h2>
                <div className="films">
                  {films.map((v) => <figure key={v._id || v.url}><video className="film" src={v.url} controls preload="metadata" />{v.title && v.title !== v.originalName && <figcaption>{v.title}</figcaption>}</figure>)}
                </div>
              </section>
            )}
          </div>
          <Facts p={p} />
        </div>
      </div>
    </>
  );
}
