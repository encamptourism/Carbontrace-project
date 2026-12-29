import { useRouter } from "next/router";
import { useState } from "react";
import { api, moveStage, useApi } from "@/lib/api";
import Photo from "@/components/Photo";
import { photoFor } from "@/lib/photos";
import { Banner, Field, Problem, Title } from "@/components/ui";
import { DOC_MB, DOC_TYPES, FIRST_YEAR, KINDS, MAX_DOCS, MAX_VIDEOS, PHOTO, PHOTO_TYPES, tooBig, VIDEO_MB, VIDEO_TYPES, webUrl } from "@/lib/projects";

const NEW = "__new", OTHER = "Other";

// Adds a project (as Draft or Submitted), or edits `project` when given one.
export default function ProjectForm({ project }) {
  const router = useRouter();
  const groups = useApi("/project-onboarding/project-groups?limit=100");
  const { type } = router.query;
  const [v, setV] = useState(project ? { ...project, projectGroup: project.projectGroup?._id } : {});
  const kind = v.projectType ?? type ?? "";
  const listed = KINDS.find((k) => k.toLowerCase() === kind.toLowerCase());
  const [other, setOther] = useState(false);
  const isOther = other || Boolean(kind && !listed);
  const [state, setState] = useState({});
  const [made, setMade] = useState(null);
  const list = [...(groups.data?.data || []), ...(made ? [made] : [])];
  const group = made && v.projectGroup === NEW ? made._id : v.projectGroup ?? (groups.data && !list.length ? NEW : "");
  function set({ target: t }) {
    if (t.type === "file") return;
    if (t.name === "kind") { setOther(t.value === OTHER); return setV({ ...v, projectType: t.value === OTHER ? "" : t.value }); }
    setV({ ...v, [t.name]: t.value });
  }

  async function submit(e) {
    e.preventDefault();
    const stage = e.nativeEvent.submitter?.value || "draft";
    const form = new FormData(e.currentTarget);
    const { groupName, kind: picked, ...f } = Object.fromEntries([...form].filter(([, x]) => typeof x === "string").map(([k, x]) => [k, x.trim()]));
    if (picked !== OTHER) f.projectType = picked;
    if (+f.toYear < +f.fromYear) return setState({ error: "The end year is before the start year." });
    if (f.mapUrl && !webUrl(f.mapUrl)) return setState({ error: "The map link should start with https://. Copy it from Share in Google Maps." });

    const chosen = (name) => form.getAll(name).filter((x) => x && x.size > 0);
    const files = [
      ...chosen("documents").map((file) => ["documents", file, "Other"]),
      ...chosen("photos").map((file) => ["documents", file, PHOTO]),
      ...chosen("videos").map((file) => ["videos", file]),
    ];
    const big = files.map(([to, file]) => tooBig(file, to === "videos" ? VIDEO_MB : DOC_MB)).find(Boolean);
    if (big) return setState({ error: big });
    if (files.filter(([to]) => to === "documents").length > MAX_DOCS) {
      return setState({ error: `A project can have ${MAX_DOCS} documents and photos in total.` });
    }
    if (files.filter(([to]) => to === "videos").length > MAX_VIDEOS) {
      return setState({ error: `A project can have up to ${MAX_VIDEOS} video files.` });
    }

    setState({ busy: true, stage });
    try {
      if (f.projectGroup === NEW) {
        const g = (await api("/project-onboarding/project-groups", { method: "POST", body: { name: groupName } })).data;
        setMade(g);
        f.projectGroup = g._id;
      }
      if (!f.programType) delete f.programType;
      const body = { ...f, fromYear: +f.fromYear, toYear: +f.toYear };
      if (!project) body.initialStage = stage;
      const { data } = await api(`/project-onboarding/projects${project ? `/${project._id}` : ""}`, {
        method: project ? "PUT" : "POST",
        body,
      });

      let failed = 0;
      for (const [i, [to, file, documentType]] of files.entries()) {
        setState({ busy: true, stage, step: `Uploading ${i + 1} of ${files.length}` });
        const uploadBody = new FormData();
        if (documentType) uploadBody.append("documentType", documentType);
        uploadBody.append(to === "videos" ? "videos" : "files", file);
        await api(`/project-onboarding/projects/${data._id}/${to}`, { method: "POST", body: uploadBody }).catch(() => { failed++; });
      }
      // If this step fails, the project page shows the same move as a button.
      if (!project && stage === "submitted") await moveStage(data._id).catch(() => {});
      const flag = stage === "draft" ? "draft=1" : "added=1";
      await router.push(`/account/${data._id}${project ? "" : `?${flag}${failed ? `&failed=${failed}` : ""}`}`);
    } catch (err) {
      setState({ error: err.message });
    }
  }

  if (groups.error) return <div className="wrap page"><Problem error={groups.error} retry={groups.reload} /></div>;
  const title = project ? "Edit project" : "Add a project";
  const button = (value, label, busy, primary) => (
    <button className={`btn${primary ? " primary" : ""}`} value={value} disabled={state.busy || !groups.data}>{state.busy && (state.stage === value || project) ? state.step || busy : label}</button>
  );
  return (
    <>
      <Title>{title}</Title>
      <Banner photo={photoFor(kind)}><div>
        <h1>{title}</h1>
        <p>{project ? "You can change these details until your documents are in." : "Save a draft whenever you like. Nothing is sent to CarbonTrace until you submit."}</p>
      </div></Banner>
    <div className="wrap page form-page">
      <form onSubmit={submit} onChange={set}>
        <fieldset className="panel">
          <legend>What kind of project is it?</legend>
          <div className="kinds">
            {[...KINDS, OTHER].map((k) => (
              <label key={k}>
                <input type="radio" name="kind" value={k} defaultChecked={k === OTHER ? isOther : k === listed} required />
                <Photo id={photoFor(k)} sizes="220px" /><span>{k}</span>
              </label>
            ))}
          </div>
          {isOther && <Field label="Which kind?" name="projectType" defaultValue={listed ? "" : kind} placeholder="Biochar, cookstoves, soil carbon" maxLength={80} required />}
        </fieldset>

        <fieldset className="panel">
          <legend>About the project</legend>
          <Field label="Project name" name="projectName" defaultValue={project?.projectName} maxLength={200} required />
          <Field label="Description" name="description" as="textarea" rows={6} defaultValue={project?.description} hint="What happens on site, who runs it, and how it cuts or stores carbon." required />
          <div className="pair">
            <Field label="Group" name="projectGroup" as="select" value={group} onChange={() => {}} hint="Keeps related projects together." required>
              <option value="" disabled>{groups.data ? "Choose a group" : "Loading groups"}</option>
              {list.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
              <option value={NEW}>Start a new group</option>
            </Field>
            {group === NEW ? <Field label="New group name" name="groupName" maxLength={120} required /> : <span />}
          </div>
          <div className="pair"><Field label="Program" name="programType" defaultValue={project?.programType} hint="Leave empty for RoU, the usual one." /><span /></div>
        </fieldset>

        <fieldset className="panel">
          <legend>Where and when</legend>
          <Field label="Location" name="location" defaultValue={project?.location} placeholder="Village or district, state" required />
          <Field label="Google Maps link" name="mapUrl" type="url" inputMode="url" defaultValue={project?.mapUrl} maxLength={1000} hint="Find the site in Google Maps, tap Share and paste the link." />
          <div className="pair">
            <Field label="First year" name="fromYear" type="number" inputMode="numeric" defaultValue={project?.fromYear} hint={`${FIRST_YEAR} or later.`} min={FIRST_YEAR} max="2100" required />
            <Field label="Last year" name="toYear" type="number" inputMode="numeric" defaultValue={project?.toYear} min={FIRST_YEAR} max="2100" required />
          </div>
        </fieldset>

        {!project && (
          <fieldset className="panel">
            <legend>Files</legend>
            <p className="panel-note">You can also add these after you submit.</p>
            <Field label="Documents" name="documents" type="file" accept={DOC_TYPES} multiple hint={`PDF, Word, Excel, PNG or JPG, up to ${DOC_MB} MB each.`} />
            <Field label="Site photos" name="photos" type="file" accept={PHOTO_TYPES} multiple hint={`PNG or JPG, up to ${DOC_MB} MB each.`} />
            <Field label="Site videos" name="videos" type="file" accept={VIDEO_TYPES} multiple hint={`MP4 or MOV works best, up to ${VIDEO_MB} MB each.`} />
          </fieldset>
        )}
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <div className="buttons">
          {project ? button(undefined, "Save changes", "Saving", true) : <>{button("submitted", "Submit project", "Submitting", true)}{button("draft", "Save as draft", "Saving")}</>}
        </div>
      </form>
    </div>
    </>
  );
}
