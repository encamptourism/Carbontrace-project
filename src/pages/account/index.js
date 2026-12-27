import Link from "next/link";
import { useApi } from "@/lib/api";
import { Note, Plots, PlotsLoading, Private, Problem, ProjectCard, Title } from "@/components/ui";

function Mine() {
  // ponytail: first 100 only; add paging when someone owns more
  const { data, error, reload } = useApi("/project-onboarding/projects?limit=100");
  const rows = data?.data || [];
  return (
    <div className="wrap pad">
      <Title>My projects</Title>
      <h1>My projects</h1>
      {error ? <Problem error={error} retry={reload} /> : !data ? <PlotsLoading /> : rows.length === 0 ? (
        <Note title="Nothing registered yet"><p>Add a project and you can follow its review from here.</p><Link href="/account/new" className="btn primary">Add a project</Link></Note>
      ) : <Plots>{rows.map((p) => <ProjectCard key={p._id} p={p} href={`/account/${p._id}`} showStatus />)}</Plots>}
    </div>
  );
}
export default function Account() { return <Private><Mine /></Private>; }
