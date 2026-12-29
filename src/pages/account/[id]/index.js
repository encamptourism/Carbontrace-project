import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { api, moveStage, useApi } from "@/lib/api";
import { Banner, Facts, Field, Note, Private, Problem, Progress, Title } from "@/components/ui";
import {
  canDelete, canEdit, canEditDetails, DOC_KINDS, DOC_MB, DOC_TYPES, MAX_DOCS, MAX_VIDEOS, money, normalizeStages, ownerMayEnter, PAYMENT, PHOTO,
  stageKeyOf, statusLabel, tooBig, VIDEO_MB, VIDEO_TYPES, videosOf, fileUrl,
} from "@/lib/projects";

const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const TYPES = { number: "number", date: "date" };

// What the current stage still asks for, as [done, text].
function needs(p, stage) {
  const r = stage?.requirements || {};
  const docs = p.documents || [], films = videosOf(p).length;
  const has = (type) => docs.some((d) => String(d.documentType || "").trim().toLowerCase() === type.trim().toLowerCase());
  return [
    r.minDocuments > 0 && [docs.length >= r.minDocuments, `${plural(r.minDocuments, "document")} or more (${docs.length} added)`],
    ...(r.requiredDocumentTypes || []).map((type) => [has(type), type]),
    r.minVideos > 0 && [films >= r.minVideos, `${plural(r.minVideos, "site video")} or more (${films} added)`],
    r.requirePayment && [["submitted", "verified"].includes(p.payment?.status), "Payment details"],
    r.requireVerifier && [Boolean(p.verifier?.name || p.verifier?.email), "A verifier, chosen by CarbonTrace"],
    r.requireIssuance && [Boolean(p.issuance?.issuedAt), "Credits issued by CarbonTrace"],
  ].filter(Boolean);
}

function StagePanel({ p, stage, next, open, onMoved }) {
  const [state, setState] = useState({});
  const key = stageKeyOf(p);
  const list = needs(p, stage);
  const mine = open && ownerMayEnter(next);
  const fields = mine ? stage?.customFields || [] : [];
  const saved = p.stageData?.[key] || {};
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true });
    try {
      await moveStage(p._id, next.key, fields.length ? values : undefined);
      setState({});
    } catch (err) {
      setState({ error: err.message });
    }
    onMoved();
  }
  return (
    <form className="note stage" onSubmit={submit}>
      <h2>{stage?.name || statusLabel(key)}</h2>
      {stage?.description && <p>{key === "draft" ? "Only you can see this draft. Submit it when the details are right." : stage.description}</p>}
      {list.length > 0 && <ul className="checks">{list.map(([ok, text]) => <li key={text} className={ok ? "ok" : ""}>{text}<span className="sr">{ok ? " (done)" : " (still needed)"}</span></li>)}</ul>}
      {fields.map((f) => (
        <Field key={f.fieldKey} label={f.label || f.fieldKey} name={f.fieldKey} defaultValue={saved[f.fieldKey]} required={f.required}
          as={f.type === "textarea" ? "textarea" : ["select", "boolean"].includes(f.type) ? "select" : "input"} type={["textarea", "select", "boolean"].includes(f.type) ? undefined : TYPES[f.type] || "text"}>
          {f.type === "select" || f.type === "boolean" ? <><option value="">Choose</option>{(f.type === "boolean" ? ["Yes", "No"] : f.options || []).map((o) => <option key={o}>{o}</option>)}</> : undefined}
        </Field>
      ))}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {mine ? <button className="btn primary" disabled={state.busy || list.some(([ok]) => !ok)}>{state.busy ? "One moment" : key === "draft" ? "Submit project" : `Continue to ${next.name.toLowerCase()}`}</button>
        : open && next && <p>{list.some(([ok]) => !ok) ? "Once this is in, CarbonTrace checks it and moves your project on." : `CarbonTrace is checking what you sent. ${next.name} comes next.`}</p>}
    </form>
  );
}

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

function Payment({ p, config, due, onDone }) {
  const [state, setState] = useState({});
  const pay = p.payment || {}, status = pay.status || "pending";
  const currency = pay.currency || config?.currency || "INR";
  // A new project stores the fee without tax, so ask for the full total until something has been sent.
  const amount = status === "pending" ? config?.totalAmount || pay.amount : pay.amount;
  const ways = config?.enabledGateways?.length ? config.enabledGateways.map((g) => [g.provider, g.displayName || g.provider]) : [["bank_transfer", "Bank transfer or UPI"]];
  const bank = config?.bankDetails || {};
  const rows = [["Account name", bank.accountName], ["Account number", bank.accountNumber], ["IFSC", bank.ifscCode], ["Bank", [bank.bankName, bank.branch].filter(Boolean).join(", ")], ["UPI", bank.upiId]].filter(([, v]) => v);

  async function submit(e) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    const big = tooBig(body.get("receipt"), DOC_MB);
    if (big) return setState({ error: big });
    if (!body.get("receipt")?.size) body.delete("receipt");
    setState({ busy: true });
    try {
      await api(`/project-onboarding/projects/${p._id}/payment`, { method: "PATCH", body });
      setState({ done: "Payment details sent." });
      onDone();
    } catch (err) {
      setState({ error: err.message });
    }
  }

  const fee = config?.totalAmount > 0 && <>The onboarding fee is <strong>{money(config.totalAmount, config.currency)}</strong>{config.taxPercent > 0 && `, including ${config.taxPercent}% tax`}.</>;
  return (
    <section id="payment">
      <h2>Payment</h2>
      {status === "pending" ? <p>{fee} {!due && "You pay after your documents and videos are in."}</p>
        : <p><strong>{PAYMENT[status]}.</strong> {money(pay.amount, currency)}{pay.referenceId && `, reference ${pay.referenceId}`}. {fileUrl(pay.receiptUrl) && <a href={pay.receiptUrl} target="_blank" rel="noopener noreferrer">View receipt</a>}</p>}
      {status === "rejected" && <p className="form-error">{pay.notes || "CarbonTrace couldn't match this payment."} Check the details and send them again.</p>}
      {due && (config?.allowManualProof === false ? <p>Ask CarbonTrace how to pay. Payment details can&apos;t be sent from here at the moment.</p> : (
        <form className="upload" onSubmit={submit}>
          {rows.length > 0 && <dl className="facts bank">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          <div className="pair">
            <Field key={amount} label={`Amount paid (${currency})`} name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" defaultValue={amount || ""} required />
            <Field label="Paid by" name="gateway" as="select" defaultValue={pay.gateway && ways.some(([k]) => k === pay.gateway) ? pay.gateway : ways[0][0]} required>{ways.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</Field>
          </div>
          <Field label="Transaction or UTR number" name="referenceId" defaultValue={pay.referenceId || ""} maxLength={100} required />
          <Field label="Receipt" name="receipt" type="file" accept=".pdf,.png,.jpg,.jpeg" hint={`PDF, PNG or JPG, up to ${DOC_MB} MB.`} />
          {state.error && <p className="form-error" role="alert">{state.error}</p>}
          {state.done && <p className="form-ok" role="status">{state.done}</p>}
          <button className="btn" disabled={state.busy}>{state.busy ? "Sending" : status === "pending" ? "Send payment details" : "Send corrected details"}</button>
        </form>
      ))}
    </section>
  );
}

function Detail() {
  const router = useRouter();
  const { id, added, draft } = router.query;
  const { data, error, reload } = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}` : null);
  const checklistApi = useApi(id ? `/project-onboarding/projects/${encodeURIComponent(id)}/stage-checklist` : null);
  const paymentApi = useApi("/project-onboarding/payment-settings/config");

  const [failed, setFailed] = useState("");
  const [last, setLast] = useState(null);
  if (data && data !== last) setLast(data);
  const p = (data || last)?.data;
  const [lastList, setLastList] = useState(null);
  if (checklistApi.data && checklistApi.data !== lastList) setLastList(checklistApi.data);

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

  const missing = [403, 404].includes(error?.status) && !last;
  if (error && !missing) return <div className="wrap pad"><Problem error={error} retry={reload} /></div>;
  if (!p && !missing) return <p className="wrap pad" role="status">Loading project</p>;
  if (!p) return <div className="wrap pad"><Note title="No project here"><p>It isn&apos;t one of yours, or the link is wrong.</p><Link href="/account" className="btn">My projects</Link></Note></div>;

  const checklist = (checklistApi.data || lastList)?.data;
  const stages = normalizeStages(checklist?.stages);
  const key = stageKeyOf(p);
  const stage = stages.find((s) => s.key === key);
  const docs = p.documents || [], videos = videosOf(p);
  const open = canEdit(p, stages);
  const lacks = (word) => needs(p, stage).some(([ok, text]) => !ok && text.includes(word));
  const wantedKinds = stage?.requirements?.requiredDocumentTypes || [];
  // CarbonTrace can ask for more files in a later stage, so uploads open again when it does.
  const addDocs = open || lacks("document") || needs(p, stage).some(([ok, text]) => !ok && wantedKinds.includes(text)), addVideos = open || lacks("site video");
  const kinds = [...new Set([...wantedKinds, ...DOC_KINDS, PHOTO, "Other"])];
  const paid = p.payment?.status || "pending";
  const payNow = paid === "rejected" || (paid !== "verified" && open && Boolean(stage?.requirements?.requirePayment));
  const payment = (payNow || paid !== "pending" || (open && paymentApi.data?.data?.totalAmount > 0)) && <Payment p={p} config={paymentApi.data?.data} due={payNow} onDone={refreshAll} />;
  const history = [...(p.stageHistory || [])].reverse();

  return (
    <>
      <Title>{p.projectName}</Title>
      <Banner p={p} />
      <div className="wrap pad">
        {draft && key === "draft" && <Note tone="good" title="Draft saved"><p>Add your files now or come back later. It&apos;s under My projects.</p></Note>}
        {added && <Note tone="good" title="Project submitted"><p>CarbonTrace has it. Here is what comes next.</p></Note>}
        {+router.query.failed > 0 && <Note tone="bad" title={`${+router.query.failed} ${+router.query.failed === 1 ? "file" : "files"} didn't upload`}><p>The project is saved. Check what&apos;s listed below and add the missing ones again.</p></Note>}

        <Progress p={p} stages={stages} />

        <div className="split work">
          <div>
        {checklistApi.error && !checklist ? <Problem error={checklistApi.error} retry={checklistApi.reload} />
          : checklist && <StagePanel key={key} p={p} stage={stage} next={checklist.nextStage} open={open} onMoved={refreshAll} />}
        {p.reviewNotes && <Note title="From the reviewer"><p>{p.reviewNotes}</p></Note>}
        {failed && <p className="form-error" role="alert">{failed}</p>}
            {payNow && payment}
            <section>
              <h2>Documents and photos</h2>
              {docs.length > 0 && (
                <ul className="docs">
                  {docs.map((d, i) => (
                    <li key={d._id || i}>
                      {fileUrl(d.url) ? <a href={d.url} target="_blank" rel="noopener noreferrer">{d.originalName || "Document"}</a> : <span>{d.originalName || "Document"}</span>}
                      <span>
                        {d.documentType}
                        {open && <> <button type="button" className="plain" onClick={() => remove(`/documents/${d._id}`, `Remove ${d.originalName || "this document"}?`, refreshAll)}>Remove<span className="sr"> {d.originalName}</span></button></>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {!addDocs ? !docs.length && <p>None were added.</p> : docs.length >= MAX_DOCS ? <p>You&apos;ve reached the limit of {MAX_DOCS} documents.</p> : (
                <Upload path={`/project-onboarding/projects/${id}/documents`} fileField="files" limit={DOC_MB} button="Upload documents" done="Uploaded." onDone={refreshAll}>
                  <Field label="What is it?" name="documentType" as="select" required>
                    {kinds.map((t) => <option key={t}>{t}</option>)}
                  </Field>
                  <Field label="Files" name="files" type="file" multiple accept={DOC_TYPES} hint={`PDF, Word, Excel, PNG or JPG, up to ${DOC_MB} MB each. You can pick several.`} required />
                </Upload>
              )}
            </section>

            <section>
              <h2>Site videos</h2>
              {videos.length > 0 && (
                <div className="films two">
                  {videos.map((v, i) => {
                    const name = v.title || v.originalName || "Video";
                    return (
                      <figure key={v._id || i}>
                        {fileUrl(v.url) && <video className="film" src={v.url} controls preload="metadata" aria-label={name} />}
                        <figcaption>{name}{open && v._id && <button type="button" className="plain" onClick={() => remove(`/videos/${v._id}`, `Remove ${name}?`, refreshAll)}>Remove<span className="sr"> {name}</span></button>}</figcaption>
                      </figure>
                    );
                  })}
                </div>
              )}
              {!addVideos ? !videos.length && <p>None were added.</p> : videos.length >= MAX_VIDEOS ? <p>You&apos;ve reached the limit of {MAX_VIDEOS} videos.</p> : (
                <Upload path={`/project-onboarding/projects/${id}/videos`} fileField="videos" limit={VIDEO_MB} button="Upload videos" done="Uploaded." onDone={refreshAll}>
                  <Field label="Title" name="title" placeholder="Walk around the site" maxLength={120} />
                  <Field label="Files" name="videos" type="file" multiple accept={VIDEO_TYPES} hint={`Up to ${VIDEO_MB} MB each. MP4 or MOV works best. You can pick several.`} required />
                </Upload>
              )}
            </section>
            {!payNow && payment}
            <section className="prose"><h2>About this project</h2><p>{p.description}</p></section>
            {history.length > 0 && (
              <section>
                <h2>History</h2>
                <ul className="docs">
                  {history.map((h, i) => <li key={h._id || i}><span><strong>{h.stageName || statusLabel(h.toStage, stages)}</strong>{h.notes && <><br />{h.notes}</>}</span><span>{h.changedAt && day(h.changedAt)}</span></li>)}
                </ul>
              </section>
            )}
          </div>
          <div>
            <Facts p={p} />
            {canEditDetails(p) && (
              <div className="actions">
                <Link href={`/account/${id}/edit`} className="btn">Edit details</Link>
                {canDelete(p) && <button className="plain" onClick={() => remove("", `Delete ${p.projectName}? This can't be undone.`, () => router.push("/account"))}>Delete project</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
export default function Mine() { return <Private><Detail /></Private>; }
