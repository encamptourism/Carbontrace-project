import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { api, moveStage, useApi } from "@/lib/api";
import { Facts, Field, Note, Private, Problem, ProjectBanner, ProjectPhoto, Title, Tracker } from "@/components/ui";
import { canDelete, canEdit, canEditDetails, DOC_KINDS, DOC_MB, DOC_TYPES, MAX_DOCS, MAX_VIDEOS, money, normalizeStages, ownerMayEnter, ownerView, PAYMENT, PHOTO, stageKeyOf, statusLabel, tooBig, VIDEO_MB, VIDEO_TYPES, videosOf, fileUrl, isRejected } from "@/lib/projects";

const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const TYPES = { number: "number", date: "date" };

// What the current stage still asks for, as [done, text, state, where on the page].
function needs(p, stage) {
  const r = stage?.requirements || {};
  const docs = p.documents || [], films = videosOf(p).length;
  const has = (type) => docs.some((d) => String(d.documentType || "").trim().toLowerCase() === type.trim().toLowerCase());
  const added = (n) => (n ? `${n} added` : "Not added yet");
  const paid = ["submitted", "verified"].includes(p.payment?.status);
  return [
    r.minDocuments > 0 && [docs.length >= r.minDocuments, r.minDocuments === 1 ? "At least one document" : `At least ${plural(r.minDocuments, "document")}`, added(docs.length), "#documents"],
    ...(r.requiredDocumentTypes || []).map((type) => [has(type), type, has(type) ? "Added" : "Not added yet", "#documents"]),
    r.minVideos > 0 && [films >= r.minVideos, r.minVideos === 1 ? "At least one site video" : `At least ${plural(r.minVideos, "site video")}`, added(films), "#videos"],
    r.requirePayment && [paid, "Payment details", PAYMENT[p.payment?.status || "pending"], "#payment"],
    r.requireVerifier && [Boolean(p.verifier?.name || p.verifier?.email), "A verifier", "Chosen by CarbonTrace"],
    r.requireIssuance && [Boolean(p.issuance?.issuedAt), "Credits issued", "Done by CarbonTrace"],
  ].filter(Boolean);
}

function StagePanel({ p, stage, next, open, onMoved }) {
  const [state, setState] = useState({});
  const key = stageKeyOf(p);
  const list = needs(p, stage), view = ownerView(p, stage ? [stage] : []);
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
    <form className={`stage ${view.turn}`} onSubmit={submit}>
      <div className="stage-photo"><ProjectPhoto p={p} nth={1} sizes="(max-width: 860px) 100vw, 500px" /></div>
      <h2>{view.title}</h2>
      {view.text && <p>{view.text}</p>}
      {list.length > 0 && (
        <ul className="checks">
          {list.map(([ok, text, state, where]) => <li key={text} className={ok ? "ok" : ""}>{where && open ? <a href={where}>{text}</a> : <span>{text}</span>}<span>{state}</span></li>)}
        </ul>
      )}
      {fields.map((f) => (
        <Field key={f.fieldKey} label={f.label || f.fieldKey} name={f.fieldKey} defaultValue={saved[f.fieldKey]} required={f.required}
          as={f.type === "textarea" ? "textarea" : ["select", "boolean"].includes(f.type) ? "select" : "input"} type={["textarea", "select", "boolean"].includes(f.type) ? undefined : TYPES[f.type] || "text"}>
          {f.type === "select" || f.type === "boolean" ? <><option value="">Choose</option>{(f.type === "boolean" ? ["Yes", "No"] : f.options || []).map((o) => <option key={o}>{o}</option>)}</> : undefined}
        </Field>
      ))}
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {mine ? <button className="btn primary" disabled={state.busy || list.some(([ok]) => !ok)}>{state.busy ? "One moment" : key === "draft" ? "Submit project" : `Continue to ${next.name.replace(/ pending$/i, "").toLowerCase()}`}</button>
        : view.turn === "you" && next && <p>Once this is in, CarbonTrace checks it and moves your project on.</p>}
      {view.turn === "done" && <Link href={`/projects/${p._id}`} className="btn">See the public page</Link>}
    </form>
  );
}

// Open when something is needed, otherwise folded behind a line of text.
const Fold = ({ open, label, children }) => (open ? children : <details className="fold"><summary>{label}</summary>{children}</details>);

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

  const fee = config?.totalAmount > 0;
  return (
    <section id="payment" className={`panel${due ? " full" : ""}`}>
      <h2>Payment</h2>
      {status === "pending"
        ? <>{fee && <p className="fee"><strong>{money(config.totalAmount, config.currency)}</strong> onboarding fee{config.taxPercent > 0 && `, including ${config.taxPercent}% tax`}</p>}{!due && <p>You pay after your documents and videos are in.</p>}</>
        : <><p className="fee"><strong>{money(pay.amount, currency)}</strong> {PAYMENT[status]}</p><p>{pay.referenceId && `Transaction ${pay.referenceId}. `}{fileUrl(pay.receiptUrl) && <a href={pay.receiptUrl} target="_blank" rel="noopener noreferrer">View receipt</a>}</p></>}
      {status === "rejected" && <p className="form-error">{pay.notes || "CarbonTrace couldn't match this payment."} Check the details and send them again.</p>}
      {due && (config?.allowManualProof === false ? <p>Ask CarbonTrace how to pay. Payment details can&apos;t be sent from here at the moment.</p> : (
        <Fold open={status !== "submitted"} label="Something wrong? Send corrected details">
        <form onSubmit={submit}>
          {rows.length > 0 && <dl className="facts bank" aria-label="Where to pay">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          <div className="pair">
            <Field key={amount} label={`Amount paid (${currency})`} name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" defaultValue={amount || ""} required />
            <Field label="Paid by" name="gateway" as="select" defaultValue={pay.gateway && ways.some(([k]) => k === pay.gateway) ? pay.gateway : ways[0][0]} required>{ways.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</Field>
          </div>
          <Field label="Transaction or UTR number" name="referenceId" defaultValue={pay.referenceId || ""} maxLength={100} required />
          <Field label="Receipt" name="receipt" type="file" accept=".pdf,.png,.jpg,.jpeg" hint={`PDF, PNG or JPG, up to ${DOC_MB} MB.`} />
          {state.error && <p className="form-error" role="alert">{state.error}</p>}
          {state.done && <p className="form-ok" role="status">{state.done}</p>}
          <button className="btn primary" disabled={state.busy}>{state.busy ? "Sending" : status === "pending" ? "Send payment details" : "Send corrected details"}</button>
        </form>
        </Fold>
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
  if (error && !missing) return <div className="wrap page"><Problem error={error} retry={reload} /></div>;
  if (!p && !missing) return <p className="wrap page" role="status">Loading project</p>;
  if (!p) return <div className="wrap page"><Note title="No project here"><p>It isn&apos;t one of yours, or the link is wrong.</p><Link href="/account" className="btn">My projects</Link></Note></div>;

  const checklist = (checklistApi.data || lastList)?.data;
  const stages = normalizeStages(checklist?.stages);
  const key = stageKeyOf(p);
  const stage = stages.find((s) => s.key === key);
  const docs = p.documents || [], videos = videosOf(p);
  const open = canEdit(p, stages);
  const lacks = (word) => needs(p, stage).some(([ok, text]) => !ok && text.toLowerCase().includes(word));
  const wantedKinds = stage?.requirements?.requiredDocumentTypes || [];
  // CarbonTrace can ask for more files in a later stage, so uploads open again when it does.
  const addDocs = open || lacks("document") || needs(p, stage).some(([ok, text]) => !ok && wantedKinds.includes(text)), addVideos = open || lacks("site video");
  const kinds = [...new Set([...wantedKinds, ...DOC_KINDS, PHOTO, "Other"])];
  const paid = p.payment?.status || "pending";
  const payNow = paid === "rejected" || (paid !== "verified" && open && Boolean(stage?.requirements?.requirePayment));
  const payment = (payNow || paid !== "pending" || (open && paymentApi.data?.data?.totalAmount > 0)) && <Payment p={p} config={paymentApi.data?.data} due={payNow} onDone={refreshAll} />;
  const history = [...(p.stageHistory || [])].reverse();

  const removeButton = (path, name) => <button type="button" className="plain bad" onClick={() => remove(path, `Remove ${name}?`, refreshAll)}>Remove<span className="sr"> {name}</span></button>;
  return (
    <>
      <Title>{p.projectName}</Title>
      <ProjectBanner p={p}>
        <div><h1>{p.projectName}</h1><p>{[p.projectType, p.location].filter(Boolean).join(" in ")}</p></div>
        {canEditDetails(p) && <Link href={`/account/${id}/edit`} className="btn">Edit details</Link>}
      </ProjectBanner>
    <div className="wrap page work">

      <Tracker p={p} stages={stages} />

      <div className="work-main">
        {draft && key === "draft" && <p className="flash" role="status">Draft saved. You&apos;ll find it under My projects.</p>}
        {added && key === "document_pending" && <p className="flash" role="status">Project submitted. CarbonTrace has it now.</p>}
        {+router.query.failed > 0 && <Note tone="bad" title={`${+router.query.failed} ${+router.query.failed === 1 ? "file" : "files"} didn't upload`}><p>The project is saved. Check what&apos;s listed below and add the missing ones again.</p></Note>}
        {checklistApi.error && !checklist ? <Problem error={checklistApi.error} retry={checklistApi.reload} />
          : checklist && <StagePanel key={key} p={p} stage={stage} next={checklist.nextStage} open={open} onMoved={refreshAll} />}
        {p.reviewNotes && <Note title="Note from the reviewer"><p>{p.reviewNotes}</p></Note>}
        {failed && <p className="form-error" role="alert">{failed}</p>}
        {payNow && payment}

        <section id="documents" className="panel">
          <h2>Documents and photos</h2>
          {docs.length > 0 && (
            <ul className="docs">
              {docs.map((d, i) => {
                const name = d.originalName || "Document";
                return (
                  <li key={d._id || i}>
                    <span className="ext" aria-hidden>{(name.match(/\.(\w{2,4})$/)?.[1] || "file").toUpperCase()}</span>
                    <span>{fileUrl(d.url) ? <a href={d.url} target="_blank" rel="noopener noreferrer">{name}</a> : name}<small>{d.documentType}</small></span>
                    {open && removeButton(`/documents/${d._id}`, name)}
                  </li>
                );
              })}
            </ul>
          )}
          {!addDocs ? !docs.length && <p>None were added.</p> : docs.length >= MAX_DOCS ? <p>You&apos;ve reached the limit of {MAX_DOCS} documents.</p> : (
            <Fold open={!docs.length || lacks("document")} label="Add more documents or photos">
            <Upload path={`/project-onboarding/projects/${id}/documents`} fileField="files" limit={DOC_MB} button="Upload documents" done="Uploaded." onDone={refreshAll}>
              <Field label="Files" name="files" type="file" multiple accept={DOC_TYPES} hint={`Choose or drop several at once. PDF, Word, Excel, PNG or JPG, up to ${DOC_MB} MB each.`} required />
              <Field label="What are they?" name="documentType" as="select" required>{kinds.map((t) => <option key={t}>{t}</option>)}</Field>
            </Upload>
            </Fold>
          )}
        </section>

        <section id="videos" className="panel">
          <h2>Site videos</h2>
          {videos.length > 0 && (
            <div className="films">
              {videos.map((v, i) => {
                const name = v.title || v.originalName || "Video";
                return (
                  <figure key={v._id || i}>
                    {fileUrl(v.url) && <video className="film" src={v.url} controls preload="metadata" aria-label={name} />}
                    <figcaption>{name}{open && v._id && removeButton(`/videos/${v._id}`, name)}</figcaption>
                  </figure>
                );
              })}
            </div>
          )}
          {!addVideos ? !videos.length && <p>None were added.</p> : videos.length >= MAX_VIDEOS ? <p>You&apos;ve reached the limit of {MAX_VIDEOS} videos.</p> : (
            <Fold open={!videos.length || lacks("site video")} label="Add more videos">
            <Upload path={`/project-onboarding/projects/${id}/videos`} fileField="videos" limit={VIDEO_MB} button="Upload videos" done="Uploaded." onDone={refreshAll}>
              <Field label="Files" name="videos" type="file" multiple accept={VIDEO_TYPES} hint={`A phone video walking around the site is enough. Up to ${VIDEO_MB} MB each.`} required />
              <Field label="Title" name="title" maxLength={120} />
            </Upload>
            </Fold>
          )}
        </section>
        {!payNow && payment}

        <section className="panel prose tall"><h2>Project details</h2><p>{p.description}</p><Facts p={p} brief /></section>
        {history.length > 0 && (
          <section className="panel">
            <h2>History</h2>
            <ul className="history">{history.map((h, i) => <li key={h._id || i}><span>{h.changedAt && day(h.changedAt)}</span><div><strong>{h.stageName || statusLabel(h.toStage, stages)}</strong>{h.notes && <p>{h.notes}</p>}</div></li>)}</ul>
          </section>
        )}
        {canDelete(p) && <button className="plain bad" onClick={() => remove("", `Delete ${p.projectName}? This can't be undone.`, () => router.push("/account"))}>Delete this draft</button>}
      </div>
    </div>
    </>
  );
}
export default function Mine() { return <Private><Detail /></Private>; }
