"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { Badge, Button, Callout, Card, CardTitle, ErrorState, Field, Loading, cx, inputClass } from "@atlas/ui";
import { RadarChart } from "@/components/charts";
import { ConfirmButton } from "@/components/ConfirmButton";
import { useApp } from "@/components/Providers";
import { apiGet, apiSend, useApi, useLocal } from "@/lib/client";

type State = "scored" | "absent" | "unknown" | "not_applicable";
type Practice = { key: string; text: string; evidence?: string; role?: string };
type Template = { slug: string; name: string; summary: string; disclaimer: string; scale: { level: number; name: string; description: string }[]; domains: { key: string; name: string; role?: string; read_more?: string; practices: Practice[] }[] };
type Resp = { level: number; state: State; evidence_checked: boolean };
type Action = { domain: string; practice_key: string; practice: string; state: string; level: number | null; why: string; role: string | null; evidence: string | null; review_interval: string; read_more: string | null };
type Report = { domains: { key: string; name: string; score: number | null; weight: number; coverage_percent: number | null; applicable: number; practices: number; states: Record<string, number>; read_more: string | null }[]; overall: number | null;
  coverage: { questions: number; applicable: number; with_a_score: number; percent: number | null; evidence_checked: number; scored: number; absent: number; unknown: number; not_applicable: number; unanswered: number };
  unscored_domains: string[]; plan: Record<string, Action[]>; target_level: number; levels: string[]; reading: string };
const GUEST_KEY = "transport-atlas.assessment.guest", HORIZONS = ["30 days", "90 days", "365 days"];
const OTHER: [State, string, string][] = [["absent", "Not in place", "We do not do this. Counts as 0."], ["unknown", "I don’t know", "Not scored. Lowers coverage."], ["not_applicable", "Does not apply", "Left out of the total."]];
const STATE_LABEL: [string, string, string][] = [["scored", "Rated 1 to 5", "In the score"], ["absent", "Not in place", "Scored as 0"], ["unknown", "I don’t know", "Not in the score, lowers coverage"], ["unanswered", "Not answered yet", "Not in the score, lowers coverage"], ["not_applicable", "Does not apply", "Left out completely"]];

export function Assessment() {
  const { me } = useApp();
  const tpl = useApi<Template>("/assessment/template");
  const [guest, setGuest, ready] = useLocal<Record<string, Resp>>(GUEST_KEY, {});
  const [responses, setResponses] = useState<Record<string, Resp>>({}), [weights, setWeights] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false), [report, setReport] = useState<Report | null>(null), [scoreError, setScoreError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null), [savedId, setSavedId] = useState<number | null>(null), [title, setTitle] = useState("My check"), [status, setStatus] = useState<string | null>(null);
  const canSave = !!me?.authenticated && ["organization_assessment_user", "reviewer", "administrator"].includes(me.role);
  const mine = useApi<{ items: { id: number; title: string; updated_at: string; overall: number | null; coverage_percent: number | null }[] }>(canSave ? "/assessments" : null);
  const seq = useRef(0);

  useEffect(() => { if (ready && !loaded) { setResponses(guest); setLoaded(true); } }, [ready, loaded, guest]);
  // Guest answers stay in this browser. Saved checks live on the server for their owner and are not mirrored here.
  useEffect(() => { if (loaded && savedId === null) setGuest(responses); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [responses, loaded, savedId]);
  const payload = useMemo(() => Object.entries(responses).map(([question_key, r]) => ({ question_key, ...r })), [responses]);
  useEffect(() => {
    if (!tpl.data) return;
    const id = ++seq.current;
    const t = setTimeout(() => { apiSend<Report>("POST", "/assessment/score", { responses: payload, weights }).then((r) => { if (id === seq.current) { setReport(r); setScoreError(null); } }).catch((e) => { if (id === seq.current) setScoreError(e.message); }); }, 400);
    return () => clearTimeout(t);
  }, [payload, weights, tpl.data]);

  if (tpl.loading) return <Loading label="Loading the questions" />;
  if (tpl.error || !tpl.data) return <ErrorState message={tpl.error ?? "The questions are not available"} onRetry={tpl.reload} />;
  const t = tpl.data;
  const set = (k: string, patch: Partial<Resp> | null) => setResponses((s) => { const n = { ...s }; if (patch === null) delete n[k]; else n[k] = { ...(s[k] ?? { level: 0, state: "scored", evidence_checked: false }), ...patch }; return n; });
  const attempt = async (what: string, f: () => Promise<void>) => { setStatus(null); try { await f(); } catch (e: any) { setStatus(`Could not ${what}: ${e.message}`); } };
  const save = () => attempt("save", async () => { const body = { title: title.trim() || "My check", responses: payload }; const r = savedId ? await apiSend<any>("PUT", `/assessments/${savedId}`, body) : await apiSend<any>("POST", "/assessments", body); setSavedId(r.id); mine.reload(); setStatus("Saved. Only your account can open it."); });
  const load = (id: number) => attempt("open it", async () => { const r = await apiGet<any>(`/assessments/${id}`); setSavedId(r.id); setResponses(Object.fromEntries(r.responses.map((x: any) => [x.question_key, { level: x.level, state: x.state, evidence_checked: x.evidence_checked }]))); setTitle(r.title); setStatus(`Opened “${r.title}”.`); });
  const remove = (id: number) => attempt("delete it", async () => { await apiSend("DELETE", `/assessments/${id}`); if (savedId === id) { setResponses({}); setSavedId(null); } mine.reload(); setStatus("Deleted."); });
  const chosen = (r: Resp | undefined) => !r ? "Not answered" : r.state === "scored" ? (r.level ? `${r.level} ${t.scale.find((s) => s.level === r.level)?.name}` : "Not answered") : OTHER.find(([k]) => k === r.state)![1];
  const c = report?.coverage, any = !!c && c.unanswered < c.questions, actions = report ? HORIZONS.reduce((n, h) => n + report.plan[h].length, 0) : 0;

  return (
    <div className="space-y-5">
      <Callout tone="caution" title="Read this first">{t.disclaimer} Do not type names, addresses, passwords or system details anywhere in this check.</Callout>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <div className="min-w-0 space-y-3">
          <Card><h2 className="text-base font-semibold">How to answer</h2><dl className="mt-2 grid gap-x-5 gap-y-1 text-sm sm:grid-cols-2">{t.scale.map((s) => <div key={s.level}><dt className="inline font-medium">{s.level} {s.name}: </dt><dd className="inline text-muted">{s.description}</dd></div>)}{OTHER.map(([k, l, d]) => <div key={k}><dt className="inline font-medium">{l}: </dt><dd className="inline text-muted">{d}</dd></div>)}</dl></Card>
          {t.domains.map((d) => { const dr = report?.domains.find((x) => x.key === d.key), isOpen = open === d.key; return (
            <section key={d.key} className="rounded-lg border border-line bg-surface">
              <h2><button type="button" aria-expanded={isOpen} aria-controls={`dom-${d.key}`} onClick={() => setOpen(isOpen ? null : d.key)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left"><span className="flex-1 font-semibold">{d.name}</span><span className="text-xs text-muted">{d.practices.length - (dr?.states.unanswered ?? d.practices.length)} of {d.practices.length} answered</span>{dr?.score != null ? <Badge tone="accent">{dr.score.toFixed(1)} of 5</Badge> : <Badge>No score</Badge>}</button></h2>
              <div id={`dom-${d.key}`} className={cx("border-t border-line px-4 py-3 print:block", !isOpen && "hidden")}>
                <ul className="space-y-5">{d.practices.map((p) => { const r = responses[p.key]; const pill = "min-h-8 rounded-md border px-2 text-sm font-medium"; return (
                  <li key={p.key}><fieldset><legend className="text-[0.95rem]">{p.text}</legend>
                    <div role="radiogroup" aria-label={`Answer for: ${p.text}`} className="mt-1.5 flex flex-wrap items-center gap-1">
                      {t.scale.map((s) => { const on = r?.state === "scored" && r.level === s.level; return <button key={s.level} type="button" role="radio" aria-checked={on} title={`${s.name}: ${s.description}`} onClick={() => set(p.key, { level: s.level, state: "scored" })} className={cx(pill, "min-w-8", on ? "border-transparent bg-accent text-accent-fg" : "border-line text-muted hover:text-fg")}>{s.level}<span className="sr-only"> {s.name}</span></button>; })}
                      {OTHER.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={r?.state === k} onClick={() => set(p.key, { level: 0, state: k, evidence_checked: false })} className={cx(pill, r?.state === k ? "border-transparent bg-accent text-accent-fg" : "border-line text-muted hover:text-fg")}>{l}</button>)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm text-muted"><span>{chosen(r)}</span>{r && <button type="button" className="link" onClick={() => set(p.key, null)}>Clear<span className="sr-only"> the answer for: {p.text}</span></button>}</div>
                    {r?.state === "scored" && r.level > 0 && <label className="mt-1 flex items-start gap-2 text-sm text-muted"><input type="checkbox" className="mt-1" checked={r.evidence_checked} onChange={(e) => set(p.key, { evidence_checked: e.target.checked })} /><span>I have seen the proof{p.evidence ? `, for example: ${p.evidence}` : ""}</span></label>}
                  </fieldset></li>); })}</ul>
                {(dr?.read_more ?? d.read_more) && <p className="mt-3 text-sm"><Link className="link" href={(dr?.read_more ?? d.read_more)!}>Read the guidance for this area</Link></p>}
              </div>
            </section>); })}
        </div>
        <div className="space-y-5">
          <Card aria-live="polite">
            <CardTitle action={<Button size="sm" onClick={() => window.print()}><Printer size={14} aria-hidden />Print</Button>}>Your result</CardTitle>
            {scoreError && <p role="alert" className="text-sm text-danger">The score is not available: {scoreError}</p>}
            {report && !any && <p className="py-4 text-sm text-muted">Open an area and answer a question. Anything you leave blank stays out of the score. It does not count as zero.</p>}
            {report && any && c && <>
              <dl className="grid grid-cols-2 gap-3"><div><dt className="text-xs text-muted">Score</dt><dd className="num text-3xl font-semibold">{report.overall?.toFixed(1) ?? "None"}{report.overall !== null && <span className="ml-1 text-sm font-normal text-muted">of 5</span>}</dd></div><div><dt className="text-xs text-muted">Coverage</dt><dd className="num text-3xl font-semibold">{c.percent ?? 0}%</dd><dd className="text-xs text-muted">{c.with_a_score} of {c.applicable} that apply</dd></div></dl>
              <p className="mt-2 text-sm">{report.reading}</p>
              <table className="mt-3 w-full text-sm"><caption className="sr-only">Answers by kind</caption><tbody>{STATE_LABEL.map(([k, l, m]) => <tr key={k} className="border-t border-line"><th scope="row" className="py-1 pr-2 text-left font-medium">{l}</th><td className="num py-1 pr-3 text-right">{(c as any)[k]}</td><td className="py-1 text-xs text-muted">{m}</td></tr>)}</tbody></table>
              {report.domains.some((d) => d.score !== null) && <div className="mt-3"><RadarChart title="Score by area" description="Average for each area. An area without a score has no point; see the table." max={5} height={350} indicators={report.domains.map((d) => d.name)} series={[{ name: "Your score", values: report.domains.map((d) => d.score) }]} /></div>}
              {report.unscored_domains.length > 0 && <p className="mt-2 text-sm text-muted"><span className="font-medium text-fg">No score yet: </span>{report.unscored_domains.join(", ")}.</p>}
            </>}
          </Card>
          {report && <Card>
            <CardTitle sub="Which areas matter most to you? 0 leaves an area out of the score. These weights are not saved.">Areas and weights</CardTitle>
            <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Score, coverage and weight by area</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1 pr-2">Area</th><th scope="col" className="py-1 pr-2 text-right">Score</th><th scope="col" className="py-1 pr-2 text-right">Coverage</th><th scope="col" className="py-1">Weight</th></tr></thead><tbody>{report.domains.map((d) => <tr key={d.key} className="border-t border-line"><th scope="row" className="py-1 pr-2 text-left font-normal">{d.name}</th><td className="num py-1 pr-2 text-right">{d.score?.toFixed(1) ?? "none"}</td><td className="num py-1 pr-2 text-right">{d.coverage_percent === null ? "n/a" : `${d.coverage_percent}%`}</td><td className="py-1"><select aria-label={`Weight for ${d.name}`} className="rounded border border-line bg-surface px-1 py-0.5" value={weights[d.key] ?? 1} onChange={(e) => setWeights((w) => ({ ...w, [d.key]: Number(e.target.value) }))}>{[0, 1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></td></tr>)}</tbody></table></div>
          </Card>}
        </div>
      </div>
      {report && any && <Card>
        <CardTitle sub={actions ? "Built from your answers. A starting point to talk through, not professional advice." : "Nothing to plan from the answers so far."}>Your 30, 90 and 365 day plan</CardTitle>
        <div className="grid gap-5 lg:grid-cols-3">{HORIZONS.map((h) => <section key={h} aria-label={`Within ${h}`}><h3 className="font-semibold">Within {h} <span className="font-normal text-muted">({report.plan[h].length})</span></h3>
          {report.plan[h].length === 0 ? <p className="mt-1 text-sm text-muted">Nothing here.</p> : <ul className="mt-2 max-h-[36rem] space-y-2 overflow-y-auto text-sm print:max-h-none" tabIndex={0} aria-label={`Actions within ${h}`}>{report.plan[h].map((a) => <li key={a.practice_key} className="rounded-md border border-line p-2.5"><p className="text-xs text-muted">{a.domain}</p><p className="font-medium">{a.practice}</p><p className="mt-1">{a.why}</p><p className="mt-1 text-xs text-muted">{a.role && <>Who: {a.role}. </>}{a.evidence && <>Proof: {a.evidence}. </>}{a.review_interval}.</p></li>)}</ul>}</section>)}</div>
      </Card>}
      <Card className="no-print"><CardTitle>Where your answers are kept</CardTitle>
        {canSave ? <div className="space-y-3"><p className="text-sm text-muted">{savedId ? "This check is saved on the server. Only your account can open it." : "This check is only in this browser until you save it."}</p>
          <div className="max-w-sm"><Field label="Title" htmlFor="as-title" hint="Do not use your organization’s name."><input id="as-title" className={inputClass} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></Field></div>
          <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={save}>{savedId ? "Save changes" : "Save to my account"}</Button><Button onClick={() => { setResponses({}); setSavedId(null); setTitle("My check"); setStatus(null); }}>Start a new one</Button></div>
          {!!mine.data?.items.length && <ul className="divide-y divide-line text-sm">{mine.data.items.map((a) => <li key={a.id} className="flex flex-wrap items-center gap-2 py-1.5"><button type="button" className="link text-left" onClick={() => load(a.id)}>{a.title}</button><span className="text-xs text-muted">score {a.overall?.toFixed(1) ?? "none"}, coverage {a.coverage_percent ?? 0}%, {a.updated_at.slice(0, 10)}</span><span className="ml-auto"><ConfirmButton confirmLabel="Delete" onConfirm={() => remove(a.id)}>Delete</ConfirmButton></span></li>)}</ul>}</div>
          : <div className="space-y-2 text-sm text-muted"><p><strong className="text-fg">Guest.</strong> Your answers stay in this browser. The server works out the score and keeps nothing.</p><p>{me?.authenticated ? "Your account type cannot save checks. Create an organization account to save them." : <><Link className="link" href="/account">Create an organization account</Link> to save a check and come back later.</>}</p><ConfirmButton confirmLabel="Clear all answers" onConfirm={() => setResponses({})}>Clear my answers</ConfirmButton></div>}
        {status && <p role="status" className="mt-2 text-sm">{status}</p>}
      </Card>
    </div>
  );
}
