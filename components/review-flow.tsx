"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { DragEvent, FormEvent, KeyboardEvent } from "react";
import { roles } from "@/lib/roles";

const levels = ["Student or fresher", "1 to 3 years", "3 to 8 years", "8+ years"];
const regions = ["Pakistan", "Middle East", "UK/Europe", "US/Canada", "Remote international"];

export function ReviewFlow() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [ready, setReady] = useState(false);
  const [previousReport, setPreviousReport] = useState<string | null>(null);
  const [mode, setMode] = useState<"general" | "job">("general");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stages, setStages] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function redeem(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await fetch("/api/code/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      if (d.alreadyUsed && d.reportToken) { router.push(`/report/${d.reportToken}`); return; }
      setPreviousReport(d.previousReportToken || null);
      setReady(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not verify the code."); }
    finally { setBusy(false); }
  }

  async function review(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setStages([]);
    const form = new FormData(e.currentTarget);
    if (file) form.set("resume", file);
    try {
      const r = await fetch("/api/review", { method: "POST", body: form });
      if (!r.body) throw new Error("Your browser could not start the review.");
      const reader = r.body.getReader(), decoder = new TextDecoder();
      let buffer = "", token = "";
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const rows = buffer.split("\n"); buffer = rows.pop() || "";
        for (const row of rows) {
          if (!row) continue;
          const message = JSON.parse(row);
          if (message.stage) setStages((s) => [...s, message.message]);
          if (message.error) throw new Error(message.error);
          if (message.done) token = message.reportToken;
        }
        if (done) break;
      }
      if (token) router.push(`/report/${token}`);
      else throw new Error("The connection ended before we could show a report. Re-enter your access code to recover it if the review completed.");
    } catch (e) { setError(e instanceof Error ? e.message : "Review could not be completed."); }
    finally { setBusy(false); }
  }

  function dropFile(e: DragEvent<HTMLDivElement>) {
    e.preventDefault(); setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) { setFile(dropped); setError(""); }
  }
  function activatePicker(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.current?.click(); }
  }

  return <section style={{ maxWidth: 800 }}>
    {!ready ? <form onSubmit={redeem} style={{ borderTop: "1px solid var(--rule)", paddingTop: 24 }}>
      <div className="field"><label htmlFor="access-code">Access code</label><input id="access-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="XXXXX-XXXXX" autoComplete="one-time-code" required maxLength={20} /><small>Spaces and dashes are ignored. Codes are case-insensitive.</small></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button button-primary" disabled={busy}>{busy ? "Checking…" : "Continue →"}</button>
      <p style={{ marginTop: 22, color: "var(--muted)" }}>Need a code? <Link href="/">Request one on the home page.</Link></p>
    </form> : <>
      <div style={{ borderTop: "1px solid var(--rule)", paddingTop: 22 }}>
        {previousReport && <p role="status">A previous report is available. <Link href={`/report/${previousReport}`}>Open your previous report →</Link></p>}
        <p className="eyebrow">01 / CHOOSE YOUR REVIEW</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "18px 0 30px" }}>
          <button type="button" className={`button ${mode === "general" ? "button-primary" : ""}`} onClick={() => setMode("general")}>General review</button>
          <button type="button" className={`button ${mode === "job" ? "button-primary" : ""}`} onClick={() => setMode("job")}>Job-specific review</button>
        </div>
      </div>
      <form onSubmit={review} encType="multipart/form-data">
        <input type="hidden" name="mode" value={mode} />
        <div className="grid12">
          <div style={{ gridColumn: "span 6" }}><div className="field"><label htmlFor="level">Experience level</label><select name="level" id="level" required>{levels.map((x) => <option key={x}>{x}</option>)}</select></div></div>
          <div style={{ gridColumn: "span 6" }}><div className="field"><label htmlFor="region">Applying to</label><select name="region" id="region" required>{regions.map((x) => <option key={x}>{x}</option>)}</select></div></div>
        </div>
        {mode === "job" && <>
          <div className="field"><label htmlFor="targetRole">Target role <span style={{ fontWeight: 400 }}>(choose a role pack)</span></label><select id="targetRole" name="targetRole"><option value="">Choose a role (optional if you paste a job description)</option>{roles.map((r) => <option key={r.title} value={r.title}>{r.title}</option>)}</select></div>
          <div className="field"><label htmlFor="jobDescription">Job description <span style={{ fontWeight: 400 }}>(optional, up to 6,000 characters)</span></label><textarea id="jobDescription" name="jobDescription" maxLength={6000} placeholder="Paste the job description here. If you include both this and a target role, the description takes precedence." /><small>Only add a missing skill to your resume if you genuinely have it.</small></div>
        </>}
        <div className="field">
          <label htmlFor="resume">Resume file (PDF or DOCX)</label>
          <div className={`drop-zone${dragging ? " drop-zone-active" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={dropFile} onClick={() => fileInput.current?.click()} onKeyDown={activatePicker} role="button" tabIndex={0} aria-label="Choose a PDF or DOCX resume, or drop it here">
            <span>{file ? file.name : "Choose a file or drop it here"}</span>
            {file && <small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small>}
          </div>
          <input ref={fileInput} id="resume" type="file" name="resume" required={!file} accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { setFile(e.currentTarget.files?.[0] || null); setError(""); }} />
          <small>Maximum 4 MB. PDF files need selectable text and no more than 6 pages. Files are processed in memory and not saved.</small>
        </div>
        <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}><label htmlFor="review-website">Website</label><input id="review-website" name="website" tabIndex={-1} autoComplete="off" /></div>
        {error && <p className="error" role="alert">{error}</p>}
        {busy && <div aria-live="polite" style={{ borderTop: "1px solid var(--rule)", padding: "16px 0", margin: "18px 0" }}><p className="eyebrow">REVIEW IN PROGRESS</p><ol style={{ paddingLeft: 20 }}>{(stages.length ? stages : ["Sending your file securely…"]).map((s, i) => <li key={`${s}${i}`} style={{ margin: "5px 0" }}>{s}</li>)}</ol><p style={{ color: "var(--muted)", fontSize: 13 }}>Keep this page open. Your access code is used only after a report is saved.</p></div>}
        <button className="button button-primary" disabled={busy}>{busy ? "Review in progress…" : "Start review →"}</button>
      </form>
    </>}
  </section>;
}
