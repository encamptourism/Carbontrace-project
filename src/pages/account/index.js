import Link from "next/link";
import { useApi } from "@/lib/api";
import { Banner, Loading, Note, Private, Problem, ProjectPhoto, Title } from "@/components/ui";
import { normalizeStages, ownerView, statusLabel, stageKeyOf, stepOf } from "@/lib/projects";

const GROUPS = [["you", "Your turn"], ["us", "With CarbonTrace"], ["done", "On the register"], ["off", "Closed"]];

function Mine() {
  const { data, error, reload } = useApi("/project-onboarding/projects?limit=100");
  const stagesApi = useApi("/project-onboarding/stages");
  const stages = normalizeStages(stagesApi.data?.data), trail = stages.filter((s) => s.key !== "inactive");
  const rows = (data?.data || []).map((p) => ({ p, view: ownerView(p, stages), at: stepOf(p, trail) }));
  const waiting = rows.filter((r) => r.view.turn === "you").length;
  return (
    <>
      <Title>My projects</Title>
      <Banner photo="dawki"><div><h1>My projects</h1>{rows.length > 0 && <p>{waiting ? `${waiting} ${waiting === 1 ? "is" : "are"} waiting for you.` : "Nothing is waiting for you."}</p>}</div></Banner>
      <div className="wrap page">
      {error ? <Problem error={error} retry={reload} /> : !data ? <Loading /> : rows.length === 0 ? (
        <Note title="You haven't added a project yet"><p>Start with a draft. You only need a name, a place and a short description, and you can finish it later.</p><Link href="/account/new" className="btn primary">Add a project</Link></Note>
      ) : GROUPS.map(([turn, title]) => {
        const group = rows.filter((r) => r.view.turn === turn);
        return group.length > 0 && (
          <section key={turn} className={`mine ${turn}`}>
            <h2>{title}</h2>
            <ul>
              {group.map(({ p, view, at }) => (
                <li key={p._id}>
                  <div className="mine-photo"><ProjectPhoto p={p} sizes="(max-width: 860px) 40vw, 280px" /></div>
                  <div className="mine-body">
                  <div><h3><Link href={`/account/${p._id}`}>{p.projectName}</Link></h3><p>{p.location}</p></div>
                  <div className="mine-state">
                    <strong>{view.line}</strong>
                    {at > 0 ? <><div className="bar" aria-hidden>{trail.map((s, i) => <i key={s.key} className={i < at ? "on" : ""} />)}</div><p>{statusLabel(stageKeyOf(p), stages)}, stage {at} of {trail.length}</p></> : <p>{statusLabel(stageKeyOf(p), stages)}</p>}
                  </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      </div>
    </>
  );
}
export default function Account() { return <Private><Mine /></Private>; }
