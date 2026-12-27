import { useRouter } from "next/router";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import Terrain from "@/components/Terrain";
import { Field, Problem, Title } from "@/components/ui";
import { FIRST_YEAR, landOf, years } from "@/lib/projects";

const NEW = "__new";

// Adds a project, or edits `project` when given one.
export default function ProjectForm({ project }) {
  const router = useRouter();
  const groups = useApi("/project-onboarding/project-groups?limit=100");
  const { type } = router.query; // from the home page's "start with" links
  const [v, setV] = useState(project ? { ...project, projectGroup: project.projectGroup?._id } : {});
  const kind = v.projectType ?? type;
  const [state, setState] = useState({});
  const [made, setMade] = useState(null); // group created on a try that then failed; don't make it twice
  const list = [...(groups.data?.data || []), ...(made ? [made] : [])];
  const group = made && v.projectGroup === NEW ? made._id : v.projectGroup ?? (groups.data && !list.length ? NEW : "");
  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const { groupName, ...f } = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, x]) => [k, x.trim()]));
    if (+f.toYear < +f.fromYear) return setState({ error: "The end year is before the start year." });
    setState({ busy: true });
    try {
      if (f.projectGroup === NEW) {
        const g = (await api("/project-onboarding/project-groups", { method: "POST", body: { name: groupName } })).data;
        setMade(g);
        f.projectGroup = g._id;
      }
      if (!f.programType) delete f.programType;
      const { data } = await api(`/project-onboarding/projects${project ? `/${project._id}` : ""}`, { method: project ? "PUT" : "POST", body: { ...f, fromYear: +f.fromYear, toYear: +f.toYear } });
      await router.push(`/account/${data._id}${project ? "" : "?added=1"}`);
    } catch (err) {
      setState({ error: err.message });
    }
  }

  if (groups.error) return <div className="wrap pad"><Problem error={groups.error} retry={groups.reload} /></div>;
  const title = project ? "Edit project" : "Add a project";
  return (
    <div className="wrap pad split form-split">
      <Title>{title}</Title>
      <form onSubmit={submit} onChange={set}>
        <h1>{title}</h1>
        <p className="lead">{project ? "You can change these until the project is cleared for verification." : "Tell us what it is and where. You can attach documents and a video on the next page."}</p>
        <Field label="Project name" name="projectName" defaultValue={project?.projectName} maxLength={200} required />
        <div className="pair">
          <Field key={type} defaultValue={project?.projectType ?? type} label="Type" name="projectType" list="types" placeholder="Solar, Forestry, Water" required />
          <Field label="Program" name="programType" defaultValue={project?.programType} placeholder="RoU" />
        </div>
        <datalist id="types">{["Solar", "Wind", "Hydro", "Water", "Forestry", "Biogas", "Biochar"].map((t) => <option key={t} value={t} />)}</datalist>
        <Field label="Location" name="location" defaultValue={project?.location} placeholder="Village or district, state" required />
        <div className="pair">
          <Field label="From year" name="fromYear" type="number" inputMode="numeric" defaultValue={project?.fromYear} hint={`${FIRST_YEAR} or later.`} min={FIRST_YEAR} max="2100" required />
          <Field label="To year" name="toYear" type="number" inputMode="numeric" defaultValue={project?.toYear} min={FIRST_YEAR} max="2100" required />
        </div>
        <Field label="Group" name="projectGroup" as="select" value={group} onChange={() => {}} hint="Groups keep related projects together, such as one developer's solar sites." required>
          <option value="" disabled>{groups.data ? "Choose a group" : "Loading groups"}</option>
          {list.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
          <option value={NEW}>Start a new group</option>
        </Field>
        {group === NEW && <Field label="New group name" name="groupName" maxLength={120} required />}
        <Field label="Description" name="description" as="textarea" rows={6} defaultValue={project?.description} hint="What happens on site, who runs it, and how it cuts or stores carbon." required />
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <button className="btn primary" disabled={state.busy || !groups.data}>{state.busy ? "Saving" : project ? "Save changes" : "Submit for review"}</button>
      </form>
      <aside className="preview" aria-hidden>
        <Terrain seed={v.projectName || "new"} colors={landOf(kind)} low="bottom" />
        <div><strong>{v.projectName || "Your project"}</strong><span>{v.location || "Where it is"}</span><span>{years(v)}</span></div>
      </aside>
    </div>
  );
}
