import Link from "next/link";
import { useRouter } from "next/router";
import ProjectForm from "@/components/ProjectForm";
import { Note, Private, Problem } from "@/components/ui";
import { useApi } from "@/lib/api";
import { canEdit } from "@/lib/projects";

function Edit() {
  const { id } = useRouter().query;
  const { data, error, reload } = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}` : null);
  if (error) return <div className="wrap pad"><Problem error={error} retry={reload} /></div>;
  if (!data) return <p className="wrap pad" role="status">Loading project</p>;
  if (!canEdit(data.data)) return <div className="wrap pad"><Note title="This project can't be edited now"><p>It has been cleared for verification, so its details are fixed.</p><Link href={`/account/${id}`} className="btn">Back to the project</Link></Note></div>;
  return <ProjectForm project={data.data} />;
}
export default function EditPage() { return <Private><Edit /></Private>; }
