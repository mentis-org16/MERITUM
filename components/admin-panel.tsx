"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type CodeRow = { id: string; label: string | null; code_hint: string; status: string; analyses_used: number; analyses_allowed: number; created_at: string };
type RequestRow = { id: string; type: string; name: string | null; whatsapp: string | null; report_id: string | null; note: string | null; status: string; created_at: string };
type ReportRow = { id: string; target_role: string | null; mode: string; score: number; created_at: string };
type Finding = { category: string; severity: string; evidence: string; whyItMatters: string; howToFix: string };
type ReportDetail = { score: number; band: string; result: { summary: string; findings: Finding[] } };
type AuditRow = { id: string; action: string; created_at: string };
type State = { codes: CodeRow[]; requests: RequestRow[]; reports: ReportRow[]; audit: AuditRow[]; stats: { codesIssued: number; codesRedeemed: number; codesUsed: number; reviews: number; averageScore: number; under80: number }; pages: Record<"codes"|"requests"|"reports"|"audit",number> };
type Generated = { code: string };

async function loadAdmin(pages: State["pages"] = {codes:0,requests:0,reports:0,audit:0}): Promise<State> {
  const query = new URLSearchParams(Object.entries(pages).map(([key,value]) => [`${key}Page`,String(value)]));
  const response = await fetch(`/api/admin?${query}`, { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Admin information is unavailable.");
  return data as State;
}

export function AdminPanel() {
  const router = useRouter();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("");
  const [allowed, setAllowed] = useState("1");
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [pending, setPending] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [pages,setPages] = useState<State["pages"]>({codes:0,requests:0,reports:0,audit:0});

  useEffect(() => {
    let active = true;
    void loadAdmin(pages).then((result) => { if (active) setData(result); }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load admin information."); });
    return () => { active = false; };
  }, [pages]);

  async function refresh() {
    try { setData(await loadAdmin(pages)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not refresh admin information."); }
  }
  async function act(url: string) {
    if (actionPending) return;
    if (url.endsWith("/void") && !window.confirm("Void this access code? It can no longer be redeemed.")) return;
    if (url.endsWith("/reissue") && !window.confirm("Void this code and create a replacement?")) return;
    setError("");
    setActionPending(true);
    try {
      const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The action could not be completed.");
      if (result.code) setGenerated({ code: result.code as string });
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The action could not be completed."); }
    finally { setActionPending(false); }
  }
  async function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError("");
    try {
      const response = await fetch("/api/admin/codes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ label, analysesAllowed: Number(allowed) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create a code.");
      setGenerated({ code: result.code as string }); setLabel(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create a code."); }
    finally { setPending(false); }
  }
  async function logout() {
    setActionPending(true);
    try { const response=await fetch("/api/admin/logout", { method: "POST" });const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not sign out.");router.push("/admin/login"); }
    catch(cause){setError(cause instanceof Error?cause.message:"Could not sign out.");}
    finally{setActionPending(false);}
  }
  async function showReport(id: string) {
    try {
      const response = await fetch(`/api/admin/reports/${id}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Report unavailable.");
      setReport(result.report as ReportDetail);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Report unavailable."); }
  }
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); }
    catch { setError("Clipboard access is unavailable. Select and copy the code manually."); }
  };
  async function changePage(section: keyof State["pages"],delta: number) {
    const next={...pages,[section]:Math.max(0,pages[section]+delta)};
    setPages(next);
    try { setData(await loadAdmin(next)); } catch(cause) { setError(cause instanceof Error?cause.message:"Could not load this page."); }
  }

  if (!data) return <p role="status">{error || "Loading admin information…"}</p>;
  const stats: [string, string | number][] = [["Codes issued", data.stats.codesIssued], ["Redeemed", data.stats.codesRedeemed], ["Fully used codes", data.stats.codesUsed], ["Reviews completed", data.stats.reviews], ["Average score", data.stats.averageScore], ["Reports below 80", `${data.stats.under80}%`]];
  const pager=(section:keyof State["pages"],hasNext:boolean)=><div className="admin-actions" aria-label={`${section} pagination`}><span>Page {pages[section]+1}</span><button className="button" disabled={pages[section]===0} onClick={()=>void changePage(section,-1)}>Previous</button><button className="button" disabled={!hasNext} onClick={()=>void changePage(section,1)}>Next</button></div>;
  return <div className="admin-panel">
    <div className="admin-session"><p className="eyebrow">OWNER SESSION / 12 HOURS</p><button className="button" disabled={actionPending} onClick={logout}>Sign out</button></div>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="grid12 admin-stats" style={{ borderTop: "1px solid var(--rule)", padding: "22px 0" }}>
      {stats.map(([title, value]) => <div key={title} style={{ gridColumn: "span 2" }}><p className="eyebrow">{title}</p><p className="display" style={{ fontSize: 28, margin: "5px 0" }}>{value}</p></div>)}
    </div>
    <section className="admin-section"><p className="eyebrow">01 / ISSUE AN ACCESS CODE</p>
      <form className="admin-generation-form" onSubmit={generate}>
        <div className="field"><label htmlFor="code-label">Label <span style={{ fontWeight: 400 }}>(customer name or WhatsApp)</span></label><input id="code-label" value={label} maxLength={100} onChange={(event) => setLabel(event.target.value)} /></div>
        <div className="field"><label htmlFor="analyses">Reviews allowed</label><select id="analyses" value={allowed} onChange={(event) => setAllowed(event.target.value)}>{[1, 2, 3].map((count) => <option key={count}>{count}</option>)}</select></div>
        <button className="button button-primary" disabled={pending}>{pending ? "Generating…" : "Generate code"}</button>
      </form>
      {generated && <div role="status" className="generated-code"><p className="eyebrow">SHOW ONCE · COPY BEFORE LEAVING THIS PAGE</p><p className="display" style={{ fontSize: 36, letterSpacing: ".06em", margin: "6px 0" }}>{generated.code}</p><div className="admin-actions"><button className="button" onClick={() => void copy(generated.code)}>Copy code</button><button className="button" onClick={() => void copy(`Assalam-o-Alaikum, your MERITUM code is ${generated.code}. Open ${location.origin}/review, enter your code, choose a review and upload a PDF or DOCX.`)}>Copy WhatsApp message</button><button className="button" onClick={() => setGenerated(null)}>Dismiss</button></div></div>}
    </section>
    <section className="admin-section"><p className="eyebrow">02 / REQUESTS QUEUE</p>
      {data.requests.length === 0 ? <p>No requests yet.</p> : data.requests.map((request) => <div className="admin-request" key={request.id}>
        <div><p style={{ margin: 0 }}><strong>{request.name || "No name provided"}</strong></p><span className="eyebrow">{request.type} · {request.status} · {new Date(request.created_at).toLocaleDateString()}</span></div>
        <div>{request.whatsapp && <a href={`https://wa.me/${request.whatsapp.replace(/\D/g, "")}`}>WhatsApp {request.whatsapp} →</a>}{request.note && <p style={{ margin: "4px 0" }}>{request.note}</p>}{request.report_id && <button className="button" onClick={() => void showReport(request.report_id!)}>View report summary</button>}</div>
        {request.status !== "handled" && <button className="button" disabled={actionPending} onClick={() => void act(`/api/admin/requests/${request.id}/handled`)}>Mark handled</button>}
      </div>)}
      {pager("requests",data.requests.length===40)}
    </section>
    <section className="admin-section"><p className="eyebrow">03 / CODES</p>
      {data.codes.map((code) => <div className="admin-code-row" key={code.id}>
        <div><strong>{code.label || "Unlabelled"}</strong><div className="eyebrow">…{code.code_hint}</div></div><span>{code.status}</span><span>{code.analyses_used}/{code.analyses_allowed} reviews</span><span>{new Date(code.created_at).toLocaleDateString()}</span>
        <div className="admin-actions">{["unused", "active"].includes(code.status) && <><button className="button" disabled={actionPending} onClick={() => void act(`/api/admin/codes/${code.id}/void`)}>Void</button><button className="button" disabled={actionPending} onClick={() => void act(`/api/admin/codes/${code.id}/reissue`)}>Reissue</button></>}</div>
      </div>)}
      {pager("codes",data.codes.length===40)}
    </section>
    <section className="admin-section"><p className="eyebrow">04 / REPORTS · READ ONLY</p>
      {data.reports.map((item) => <div className="admin-report-row" key={item.id}><span>{item.target_role || item.mode}</span><span>{item.score}/100</span><span>{new Date(item.created_at).toLocaleDateString()}</span><button className="button" onClick={() => void showReport(item.id)}>View</button></div>)}
      {pager("reports",data.reports.length===40)}
    </section>
    <section className="admin-section"><p className="eyebrow">05 / ADMIN AUDIT LOG</p>
      {data.audit.length === 0 ? <p>No recorded actions.</p> : data.audit.map((entry) => <div className="admin-audit-row" key={entry.id}><span>{entry.action.replaceAll("-", " ")}</span><time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString()}</time></div>)}
      {pager("audit",data.audit.length===40)}
      <p className="eyebrow" style={{ marginTop: 20 }}>Action type and time only. No customer or report content is recorded.</p>
    </section>
    {report && <div role="dialog" aria-modal="true" aria-label="Read-only report details" className="admin-modal"><div className="admin-modal-content"><div className="admin-session"><p className="eyebrow">REPORT · READ ONLY</p><button className="button" onClick={() => setReport(null)}>Close</button></div><p className="display" style={{ fontSize: 40 }}>{report.score}/100 · {report.band}</p><p>{report.result.summary}</p><pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{JSON.stringify(report.result.findings.slice(0, 5), null, 2)}</pre></div></div>}
  </div>;
}
