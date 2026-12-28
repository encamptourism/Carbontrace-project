import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import { Banner, Facts, Field, Note, Private, Problem, Progress, Title } from "@/components/ui";
import { canEdit, DOC_MB, DOC_TYPES, MAX_DOCS, PHOTO, tooBig, VIDEO_MB, VIDEO_TYPES, webUrl } from "@/lib/projects";

function Upload({ path, limit, button, done, onDone, children }) {
  const [state, setState] = useState({});
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, body = new FormData(form);
    const big = tooBig(body.get("file"), limit);
    if (big) return setState({ error: big });
    setState({ busy: true });
    try {
      await api(path, { method: "POST", body });
      form.reset();
      setState({ done });
      onDone();
    } catch (err) { setState({ error: err.message }); }
  }
  return (
    <form className="upload" onSubmit={submit}>
      {children}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.done && <p className="form-ok" role="status">{state.done}</p>}
      <button className="btn" disabled={state.busy}>{state.busy ? "Uploading" : button}</button>
    </form>
  );
}

function Detail() {
  const router = useRouter();
  const { id, added, failed: notUploaded } = router.query;
  const { data, error, reload } = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}` : null);
  const [failed, setFailed] = useState("");
  const [last, setLast] = useState(null); // keep the page up while it refreshes after an upload
  if (data && data !== last) setLast(data);
  const p = (data || last)?.data;
  async function remove(path, question, then) {
    if (!window.confirm(question)) return;
    setFailed("");
    try { await api(`/project-onboarding/projects/${id}${path}`, { method: "DELETE" }); then(); } catch (err) { setFailed(err.message); }
  }
  const missing = [403, 404].includes(error?.status) && !last;
  if (error && !missing) return <div className="wrap pad"><Problem error={error} retry={reload} /></div>;
  if (!p && !missing) return <p className="wrap pad" role="status">Loading project</p>;
  if (!p) return <div className="wrap pad"><Note title="No project here"><p>It isn&apos;t one of yours, or the link is wrong.</p><Link href="/account" className="btn">My projects</Link></Note></div>;
  const docs = p.documents || [], open = canEdit(p);
  return (
    <>
      <Title>{p.projectName}</Title>
      <Banner p={p} />
      <div className="wrap pad">
        {added && <Note tone="good" title="Submitted for review"><p>{docs.length ? "You can add more files below." : "Add your documents below so the reviewer has everything."}</p></Note>}
        {+notUploaded > 0 && <Note tone="bad" title={`${+notUploaded} ${+notUploaded === 1 ? "file" : "files"} didn't upload`}><p>The project is saved. Check what&apos;s listed below and add the missing ones again.</p></Note>}
        <Progress p={p} />
        {p.status === "under_review" && <Note title="Under review"><p>CarbonTrace is checking your details and documents.</p></Note>}
        {p.reviewNotes && <Note title="From the reviewer"><p>{p.reviewNotes}</p></Note>}
        {failed && <p className="form-error" role="alert">{failed}</p>}
        <div className="split">
          <div>
            <section className="prose"><h2>About this project</h2><p>{p.description}</p></section>
            <section>
              <h2>Documents and photos</h2>
              {docs.length > 0 && <ul className="docs">{docs.map((d, i) => (
                <li key={d._id || i}>{webUrl(d.url) ? <a href={d.url} target="_blank" rel="noopener noreferrer">{d.originalName || "Document"}</a> : <span>{d.originalName || "Document"}</span>}<span>{d.documentType}{open && <> <button type="button" className="plain" onClick={() => remove(`/documents/${d._id}`, `Remove ${d.originalName || "this document"}?`, reload)}>Remove<span className="sr"> {d.originalName}</span></button></>}</span></li>
              ))}</ul>}
              {docs.length >= MAX_DOCS ? <p>You&apos;ve reached the limit of {MAX_DOCS} documents.</p> : (
                <Upload path={`/project-onboarding/projects/${id}/documents`} limit={DOC_MB} button="Upload document" done="Document uploaded." onDone={reload}>
                  <Field label="What is it?" name="documentType" as="select" required>
                    {["Project design document", "Monitoring report", "Land or ownership proof", "Permit or licence", PHOTO, "Other"].map((t) => <option key={t}>{t}</option>)}
                  </Field>
                  <Field label="File" name="file" type="file" accept={DOC_TYPES} hint={`PDF, Word, Excel, PNG or JPG, up to ${DOC_MB} MB.`} required />
                </Upload>
              )}
            </section>
            <section>
              <h2>Site video</h2>
              {p.video?.url && <p>{p.video.originalName || "A video"} is attached. Uploading another replaces it.</p>}
              <Upload path={`/project-onboarding/projects/${id}/video`} limit={VIDEO_MB} button="Upload video" done="Video uploaded." onDone={reload}>
                <Field label="File" name="file" type="file" accept={VIDEO_TYPES} hint={`Show the project running. MP4 or MOV works best, up to ${VIDEO_MB} MB. It appears on the public page once the project is cleared.`} required />
              </Upload>
            </section>
          </div>
          <div>
            <Facts p={p} />
            {open && (
              <div className="actions">
                <Link href={`/account/${id}/edit`} className="btn">Edit details</Link>
                <button className="plain" onClick={() => remove("", `Delete ${p.projectName}? This can't be undone.`, () => router.push("/account"))}>Delete project</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
export default function Mine() { return <Private><Detail /></Private>; }
