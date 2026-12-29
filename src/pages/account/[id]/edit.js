import Link from "next/link";
import { useRouter } from "next/router";
import ProjectForm from "@/components/ProjectForm";
import { Note, Private, Problem } from "@/components/ui";
import { useApi } from "@/lib/api";
import { canEditDetails } from "@/lib/projects";

function Edit() {
  const { id } = useRouter().query;
  const { data, error, reload } = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}` : null);
  if (error) return <div className="wrap page"><Problem error={error} retry={reload} /></div>;
  if (!data) return <p className="wrap page" role="status">Loading project</p>;
  if (!canEditDetails(data.data)) return <div className="wrap page"><Note title="This project can't be edited now"><p>Details are fixed once the documents are in. Ask CarbonTrace if something is wrong.</p><Link href={`/account/${id}`} className="btn">Back to the project</Link></Note></div>;
  return <ProjectForm project={data.data} />;
}
export default function EditPage() { return <Private><Edit /></Private>; }
