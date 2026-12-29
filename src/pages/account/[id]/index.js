import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import { Banner, Facts, Field, Note, Private, Problem, Progress, Title } from "@/components/ui";
import {
  canEdit,
  DOC_MB,
  DOC_TYPES,
  MAX_DOCS,
  MAX_VIDEOS,
  normalizeStages,
  PHOTO,
  stageKeyOf,
  statusLabel,
  tooBig,
  VIDEO_MB,
  VIDEO_TYPES,
  videosOf,
  webUrl,
} from "@/lib/projects";

function Upload({ path, fileField = "file", limit, button, done, onDone, children }) {
  const [state, setState] = useState({});
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = new FormData(form);
    const files = body.getAll(fileField).filter((f) => f && f.size > 0);
    for (const f of files) {
      const big = tooBig(f, limit);
      if (big) return setState({ error: big });
    }
    setState({ busy: true });
    try {
      await api(path, { method: "POST", body });
      form.reset();
      setState({ done });
      onDone();
    } catch (err) {
      setState({ error: err.message });
    }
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

function PaymentForm({ p, paymentConfig, onDone }) {
  const [state, setState] = useState({});
  const currency = p.payment?.currency || paymentConfig?.currency || "INR";
  const defaultAmount = p.payment?.amount || paymentConfig?.totalAmount || 0;
  const defaultGateway = p.payment?.gateway || paymentConfig?.activeGateway || "bank_transfer";

  async function submit(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    const receipt = body.get("receipt");
    if (receipt && receipt.size > 0) {
      const big = tooBig(receipt, DOC_MB);
      if (big) return setState({ error: big });
    }
    setState({ busy: true });
    try {
      await api(`/project-onboarding/projects/${p._id}/payment`, { method: "PATCH", body });
      setState({ done: "Payment details saved." });
      onDone();
    } catch (err) {
      setState({ error: err.message });
    }
  }

  return (
    <form className="upload" onSubmit={submit}>
      {paymentConfig?.totalAmount > 0 && (
        <p style={{ fontSize: "0.9rem", opacity: 0.85 }}>
          Onboarding fee: <strong>{currency} {paymentConfig.totalAmount}</strong>
          {paymentConfig.taxPercent > 0 ? ` (includes ${paymentConfig.taxPercent}% tax)` : ""}
        </p>
      )}
      {paymentConfig?.bankDetails?.accountNumber && (
        <Note title="Bank / UPI details">
          <p>
            {paymentConfig.bankDetails.bankName && <><strong>{paymentConfig.bankDetails.bankName}</strong> — </>}
            A/C: {paymentConfig.bankDetails.accountNumber}
            {paymentConfig.bankDetails.ifscCode && ` • IFSC: ${paymentConfig.bankDetails.ifscCode}`}
            {paymentConfig.bankDetails.upiId && ` • UPI: ${paymentConfig.bankDetails.upiId}`}
          </p>
        </Note>
      )}
      <div className="pair">
        <Field label={`Amount (${currency})`} name="amount" type="number" step="0.01" min="0" defaultValue={defaultAmount} required />
        <Field label="Gateway / method" name="gateway" as="select" defaultValue={defaultGateway} required>
          <option value="bank_transfer">Bank Transfer / UPI</option>
          <option value="razorpay">Razorpay</option>
          <option value="instamojo">Instamojo</option>
          <option value="stripe">Stripe</option>
        </Field>
      </div>
      <Field label="Transaction / UTR reference" name="referenceId" defaultValue={p.payment?.referenceId || ""} placeholder="Enter payment or UTR ID" required />
      <Field label="Payment receipt" name="receipt" type="file" accept=".pdf,.png,.jpg,.jpeg" hint={`Optional proof up to ${DOC_MB} MB.`} />
      {p.payment?.receiptUrl && webUrl(p.payment.receiptUrl) && (
        <p><a href={p.payment.receiptUrl} target="_blank" rel="noopener noreferrer">View uploaded receipt</a></p>
      )}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.done && <p className="form-ok" role="status">{state.done}</p>}
      <button className="btn" disabled={state.busy}>{state.busy ? "Saving" : "Submit payment details"}</button>
    </form>
  );
}

function Detail() {
  const router = useRouter();
  const { id, added, draft, failed: notUploaded } = router.query;
  const { data, error, reload } = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}` : null);
  const checklistApi = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}/stage-checklist` : null);
  const paymentApi = useApi("/project-onboarding/payment-settings/config");

  const [failed, setFailed] = useState("");
  const [stageState, setStageState] = useState({});
  const [last, setLast] = useState(null);
  if (data && data !== last) setLast(data);
  const p = (data || last)?.data;

  const refreshAll = () => {
    reload();
    checklistApi.reload();
  };

  async function remove(path, question, then) {
    if (!window.confirm(question)) return;
    setFailed("");
    try {
      await api(`/project-onboarding/projects/${id}${path}`, { method: "DELETE" });
      then();
    } catch (err) {
      setFailed(err.message);
    }
  }

  async function advanceStage(targetStageKey) {
    setStageState({ busy: true });
    try {
      await api(`/project-onboarding/projects/${id}/stage`, {
        method: "PATCH",
        body: { stage: targetStageKey },
      });
      setStageState({ done: `Moved to ${statusLabel(targetStageKey, stages)}.` });
      refreshAll();
    } catch (err) {
      setStageState({ error: err.message });
    }
  }

  const missing = [403, 404].includes(error?.status) && !last;
  if (error && !missing) return <div className="wrap pad"><Problem error={error} retry={reload} /></div>;
  if (!p && !missing) return <p className="wrap pad" role="status">Loading project</p>;
  if (!p) return <div className="wrap pad"><Note title="No project here"><p>It isn&apos;t one of yours, or the link is wrong.</p><Link href="/account" className="btn">My projects</Link></Note></div>;

  const checklist = checklistApi.data?.data;
  const stages = normalizeStages(checklist?.stages);
  const nextStage = checklist?.nextStage;
  const validation = checklist?.validation;
  const currentKey = stageKeyOf(p);
  const docs = p.documents || [];
  const videos = videosOf(p);
  const open = canEdit(p);
  const paymentConfig = paymentApi.data?.data;
  const history = [...(p.stageHistory || [])].reverse();

  return (
    <>
      <Title>{p.projectName}</Title>
      <Banner p={p} />
      <div className="wrap pad">
        {draft && <Note title="Saved as draft"><p>Complete documents, video files, and payment details below, then advance your project when ready.</p></Note>}
        {added && <Note tone="good" title="Submitted for review"><p>{docs.length ? "You can add more files below." : "Upload your required documents and video files below to keep moving through the stages."}</p></Note>}
        {+router.query.failed > 0 && <Note tone="bad" title={`${+router.query.failed} ${+router.query.failed === 1 ? "file" : "files"} didn't upload`}><p>The project is saved. Check what&apos;s listed below and add the missing ones again.</p></Note>}

        <Progress p={p} stages={stages} />

        {/* Stage Checklist & Advance Action */}
        <Note title={`Current stage: ${statusLabel(currentKey, stages)}`}>
          <p>
            Documents: <strong>{docs.length}{checklist?.metrics?.documentsRequired > 0 ? `/${checklist.metrics.documentsRequired}` : ""}</strong>
            {" • "}
            Videos: <strong>{videos.length}{checklist?.metrics?.videosRequired > 0 ? `/${checklist.metrics.videosRequired}` : ""}</strong>
            {" • "}
            Payment: <strong>{(p.payment?.status || "pending").toUpperCase()}</strong>
          </p>
          {validation && !validation.ok && (
            <p style={{ marginTop: "0.5rem" }}><strong>Required before advancing:</strong> {validation.missing.join(" • ")}</p>
          )}
          {stageState.error && <p className="form-error" role="alert">{stageState.error}</p>}
          {stageState.done && <p className="form-ok" role="status">{stageState.done}</p>}
          {nextStage && open && (
            <div style={{ marginTop: "0.75rem" }}>
              <button
                type="button"
                className="btn primary"
                disabled={stageState.busy}
                onClick={() => advanceStage(nextStage.key)}
              >
                {stageState.busy ? "Updating" : `Advance to ${nextStage.name}`}
              </button>
            </div>
          )}
        </Note>
        {p.reviewNotes && <Note title="From the reviewer"><p>{p.reviewNotes}</p></Note>}
        {failed && <p className="form-error" role="alert">{failed}</p>}

        <div className="split">
          <div>
            <section className="prose"><h2>About this project</h2><p>{p.description}</p></section>

            {/* DOCUMENTS */}
            <section>
              <h2>Documents and photos ({docs.length}/{MAX_DOCS})</h2>
              {docs.length > 0 && (
                <ul className="docs">
                  {docs.map((d, i) => (
                    <li key={d._id || i}>
                      {webUrl(d.url) ? <a href={d.url} target="_blank" rel="noopener noreferrer">{d.originalName || "Document"}</a> : <span>{d.originalName || "Document"}</span>}
                      <span>
                        {d.documentType}
                        {open && <> <button type="button" className="plain" onClick={() => remove(`/documents/${d._id}`, `Remove ${d.originalName || "this document"}?`, refreshAll)}>Remove<span className="sr"> {d.originalName}</span></button></>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {docs.length >= MAX_DOCS ? <p>You&apos;ve reached the limit of {MAX_DOCS} documents.</p> : (
                <Upload path={`/project-onboarding/projects/${id}/documents`} fileField="files" limit={DOC_MB} button="Upload document(s)" done="Document(s) uploaded." onDone={refreshAll}>
                  <Field label="What is it?" name="documentType" as="select" required>
                    {["Project design document", "Monitoring report", "Land or ownership proof", "Permit or licence", PHOTO, "Other"].map((t) => <option key={t}>{t}</option>)}
                  </Field>
                  <Field label="File(s)" name="files" type="file" multiple accept={DOC_TYPES} hint={`Select one or more PDF, Word, Excel, PNG or JPG files, up to ${DOC_MB} MB each.`} required />
                </Upload>
              )}
            </section>

            {/* MULTIPLE VIDEOS */}
            <section>
              <h2>Site videos ({videos.length}/{MAX_VIDEOS})</h2>
              {videos.length > 0 && (
                <ul className="docs">
                  {videos.map((v, i) => (
                    <li key={v._id || i}>
                      <div>
                        {webUrl(v.url) ? <a href={v.url} target="_blank" rel="noopener noreferrer">{v.title || v.originalName || "Video"}</a> : <span>{v.title || v.originalName || "Video"}</span>}
                      </div>
                      <span>
                        {v.originalName || "Video"}
                        {open && v._id && <> <button type="button" className="plain" onClick={() => remove(`/videos/${v._id}`, `Remove ${v.title || v.originalName || "this video"}?`, refreshAll)}>Remove</button></>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {videos.length >= MAX_VIDEOS ? <p>You&apos;ve reached the limit of {MAX_VIDEOS} videos.</p> : (
                <Upload path={`/project-onboarding/projects/${id}/videos`} fileField="videos" limit={VIDEO_MB} button="Upload video(s)" done="Video(s) uploaded." onDone={refreshAll}>
                  <Field label="Video title" name="title" placeholder="e.g. Site walkthrough or drone view" />
                  <Field label="Video file(s)" name="videos" type="file" multiple accept={VIDEO_TYPES} hint={`Select one or more video files (MP4, MOV, AVI, etc.), up to ${VIDEO_MB} MB each.`} required />
                </Upload>
              )}
            </section>

            {/* PAYMENT DETAILS */}
            <section>
              <h2>Payment details</h2>
              <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                Status: <strong>{(p.payment?.status || "pending").toUpperCase()}</strong>
                {p.payment?.referenceId ? ` • Ref: ${p.payment.referenceId}` : ""}
              </p>
              <PaymentForm p={p} paymentConfig={paymentConfig} onDone={refreshAll} />
            </section>

            {/* STAGE HISTORY */}
            {history.length > 0 && (
              <section>
                <h2>Stage history</h2>
                <ul className="docs">
                  {history.map((h, i) => (
                    <li key={h._id || i}>
                      <span>{h.fromStage ? `${h.fromStage} → ` : ""}<strong>{h.stageName || h.toStage}</strong>{h.notes ? ` — ${h.notes}` : ""}</span>
                      <span>{h.changedAt ? new Date(h.changedAt).toLocaleDateString() : ""}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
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
