"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Download, RotateCcw, X } from "lucide-react";
import type { SensitivityResult, SimulationParam, SimulationResult } from "@atlas/types";
import { Button, Callout, Card, CardTitle, ErrorState, Loading, SyntheticBadge, cx, inputClass } from "@atlas/ui";
import { downloadBlob, toCsv } from "@atlas/visualizations";
import { BarChart, LineChart } from "@/components/charts";
import { apiSend, useApi } from "@/lib/client";
import { useUrlState } from "@/lib/urlstate";

type Model = { slug: string; name: string; category: string; summary: string; details: { question?: string; assumptions?: string[]; invariants?: string[]; limits?: string | string[] }; parameters: SimulationParam[] };
type P = Record<string, number>;
const show = (v: unknown) => typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 2 }) : v === null || v === undefined ? "Not defined" : String(v);
const headline = (r: SimulationResult) => r.headline.value === null ? "Not defined" : r.headline.unit === "$" || /dollar/.test(r.headline.unit) ? `$${r.headline.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : `${show(r.headline.value)} ${r.headline.unit}`;

export function Lab() {
  const [u, setU] = useUrlState({ model: "intermodal-accounting", p: "" });
  const list = useApi<{ models: Model[]; notice: string }>("/simulations");
  const model = list.data?.models.find((m) => m.slug === u.model) ?? list.data?.models[0];
  if (list.loading) return <Loading label="Loading the labs" />;
  if (list.error || !model) return <ErrorState message={list.error ?? "No labs are available"} onRetry={list.reload} />;
  return (
    <div className="space-y-5">
      <div role="group" aria-label="Choose a lab" className="no-print grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{list.data!.models.map((m) => <button key={m.slug} type="button" aria-pressed={m.slug === model.slug} onClick={() => setU({ model: m.slug, p: "" })} className={cx("rounded-lg border p-3 text-left", m.slug === model.slug ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent")}><span className="block font-semibold">{m.name}</span><span className="mt-0.5 block text-sm text-muted">{m.details.question ?? m.summary}</span></button>)}</div>
      <Bench key={model.slug} model={model} initial={u.p} onParams={(p) => setU({ model: model.slug, p })} notice={list.data!.notice} />
    </div>
  );
}

function Bench({ model, initial, onParams, notice }: { model: Model; initial: string; onParams: (p: string) => void; notice: string }) {
  const defaults: P = Object.fromEntries(model.parameters.map((p) => [p.name, p.default]));
  const [params, setParams] = useState<P>(() => { const o = { ...defaults }; for (const kv of initial.split(",")) { const [k, v] = kv.split(":"); const p = model.parameters.find((x) => x.name === k), n = Number(v); if (p && v && Number.isFinite(n)) o[k] = Math.min(p.max, Math.max(p.min, p.type === "integer" ? Math.round(n) : n)); } return o; });
  const [r, setR] = useState<SimulationResult | null>(null), [base, setBase] = useState<SimulationResult | null>(null), [saved, setSaved] = useState<SimulationResult | null>(null), [sens, setSens] = useState<SensitivityResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const seq = useRef(0);
  const run = (p: P) => apiSend<SimulationResult>("POST", `/simulations/${model.slug}/run`, { params: p, seed: 42 });
  useEffect(() => { run(defaults).then(setBase).catch(() => {}); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => {
    const id = ++seq.current;
    const t = setTimeout(async () => {
      try { const [a, b] = await Promise.all([run(params), apiSend<SensitivityResult>("POST", `/simulations/${model.slug}/sensitivity`, { params, seed: 42 })]); if (id === seq.current) { setR(a); setSens(b); setErr(null); } }
      catch (e: any) { if (id === seq.current) setErr(e.message); }
      onParams(model.parameters.filter((p) => params[p.name] !== p.default).map((p) => `${p.name}:${params[p.name]}`).join(","));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);
  const ref = saved ?? base, changed = model.parameters.some((p) => params[p.name] !== p.default);
  const series = (res: SimulationResult) => res.chart.series;
  const limits = ([] as string[]).concat(model.details.limits ?? []);
  function save() {
    if (!r) return;
    const head = [`# SYNTHETIC TEACHING MODEL: ${r.model}`, `# ${r.notice}`, ...Object.entries(r.params).map(([k, v]) => `# input ${k} = ${v}`), `# ${r.headline.label} = ${r.headline.value} ${r.headline.unit}`].join("\n");
    downloadBlob(`${r.model}.csv`, new Blob([`${head}\n${toCsv(r.table.columns.map((c) => c.label), r.table.rows.map((x) => r.table.columns.map((c) => x[c.key] ?? "")))}`], { type: "text/csv" }));
  }
  const chart = r && (() => {
    const compare = ref && ref !== r && (saved || changed) ? ref : null;
    if (r.chart.kind === "bar") return <BarChart title={`${model.name}: ${r.chart.y_label}`} unit={r.chart.y_label} labels categories={r.chart.x.map(String)} series={series(r).map((s, i) => ({ name: s.name, slot: i, data: s.data }))} height={280} source="Synthetic teaching model" />;
    return <LineChart title={`${model.name}: ${r.chart.y_label}`} unit={r.chart.y_label} xName={r.chart.x_label} height={280} source="Synthetic teaching model" series={[...series(r).map((s, i) => ({ name: s.name, slot: i, data: r.chart.x.map((x, k) => [x, s.data[k]] as [string | number, number | null]) })), ...(compare ? series(compare).slice(0, 1).map((s) => ({ name: `${s.name} (${saved ? "saved" : "starting"} example)`, slot: 6, dashed: true, data: compare.chart.x.map((x, k) => [x, s.data[k]] as [string | number, number | null]) })) : [])]} />;
  })();
  return (
    <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="space-y-5">
        <Card>
          <CardTitle action={<Button size="sm" onClick={() => { setParams(defaults); setSaved(null); }}><RotateCcw size={14} aria-hidden />Reset</Button>}>Change the inputs</CardTitle>
          <div className="space-y-4">{model.parameters.map((p) => (
            <div key={p.name}><label htmlFor={`p-${p.name}`} className="text-sm font-medium">{p.title}</label>
              <div className="mt-1 flex items-center gap-3"><input id={`p-${p.name}`} type="range" className="min-w-0 flex-1 accent-[var(--accent)]" min={p.min} max={p.max} step={p.step} value={params[p.name]} onChange={(e) => setParams((s) => ({ ...s, [p.name]: Number(e.target.value) }))} />
                <input type="number" aria-label={`${p.title}, exact value`} className={cx(inputClass, "num !w-24")} min={p.min} max={p.max} step={p.step} value={params[p.name]} onChange={(e) => { const n = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(n)) setParams((s) => ({ ...s, [p.name]: Math.min(p.max, Math.max(p.min, n)) })); }} /></div>
              <p className="text-xs text-muted">From {p.min} to {p.max}. Starts at {p.default}.</p></div>))}</div>
        </Card>
        <Card><CardTitle>What the lab assumes</CardTitle><ul className="list-disc space-y-1 pl-5 text-sm">{(model.details.assumptions ?? []).map((a) => <li key={a}>{a}</li>)}</ul>{limits.length > 0 && <p className="mt-3 text-sm"><span className="font-medium">What it leaves out. </span>{limits.join(" ")}</p>}</Card>
      </div>
      <div className="min-w-0 space-y-5">
        {err && <ErrorState message={err} />}
        {!r && !err && <Loading label="Running the example" rows={2} />}
        {r && <>
          <Card>
            <CardTitle sub={model.summary} action={<><Button size="sm" onClick={() => setSaved(r)} aria-pressed={saved === r}>{saved === r ? "Saved to compare" : "Save to compare"}</Button><Button size="sm" onClick={save}><Download size={14} aria-hidden />Download</Button></>}>{model.details.question ?? model.name} <SyntheticBadge /></CardTitle>
            <div role="status" aria-live="polite"><div className="flex flex-wrap items-end gap-x-8 gap-y-2"><div><p className="text-sm text-muted">{r.headline.label}</p><p className="num text-3xl font-semibold">{headline(r)}</p></div>{ref && ref !== r && (saved || changed) && <div><p className="text-sm text-muted">{saved ? "Saved example" : "Starting example"}</p><p className="num text-xl font-semibold">{headline(ref)}</p></div>}</div><p className="mt-3 max-w-[75ch]">{r.plain}</p></div>
            {r.trial && <p className="mt-2 text-sm text-muted">Over {show(r.trial.trials)} random trials with a fixed seed: middle result {show(r.trial.p50)}, and nine in ten between {show(r.trial.p5)} and {show(r.trial.p95)}.</p>}
          </Card>
          <Card><CardTitle>{r.chart.y_label}</CardTitle>{chart}</Card>
          <Card><CardTitle sub="Every number behind the chart">The calculation</CardTitle><div className="max-h-96 overflow-auto"><table className="w-full text-sm"><caption className="sr-only">Calculation for {model.name}</caption><thead className="sticky top-0 bg-surface text-left text-xs text-muted"><tr>{r.table.columns.map((c) => <th key={c.key} scope="col" className="py-1.5 pr-4">{c.label}</th>)}</tr></thead><tbody>{r.table.rows.map((x, i) => <tr key={i} className="border-t border-line">{r.table.columns.map((c) => <td key={c.key} className="num py-1.5 pr-4">{show(x[c.key])}</td>)}</tr>)}</tbody></table></div></Card>
          <div className="grid gap-5 2xl:grid-cols-2">
            {sens && <Card><CardTitle sub="Each input moves down and up by about a quarter. The others stay as you set them.">Which input matters most?</CardTitle><BarChart title={`${r.headline.label} with each input lower and higher`} unit={r.headline.unit} horizontal categories={sens.rows.map((x) => x.title)} series={[{ name: "Lower", slot: 0, data: sens.rows.map((x) => x.low_result) }, { name: "Higher", slot: 1, data: sens.rows.map((x) => x.high_result) }]} height={Math.max(220, sens.rows.length * 52 + 60)} source="Synthetic teaching model" /></Card>}
            <Card><CardTitle sub="Rules that must hold for any input. They are checked on every run.">Does the math hold?</CardTitle><ul className="space-y-1.5 text-sm">{r.invariants.map((x) => <li key={x.name} className="flex gap-2">{x.ok ? <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-positive" /> : <X size={16} aria-hidden className="mt-0.5 shrink-0 text-danger" />}<span>{x.name}<span className="sr-only">{x.ok ? ": holds" : ": does not hold"}</span></span></li>)}</ul></Card>
          </div>
        </>}
        <Callout tone="synthetic">{notice}</Callout>
      </div>
    </div>
  );
}
