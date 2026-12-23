"use client";
import { useMemo, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { Badge, Button, Callout, Card, CardTitle, Field, SyntheticBadge, cx, inputClass } from "@atlas/ui";
import { downloadBlob, toCsv } from "@atlas/visualizations";
import { BarChart, LineChart } from "@/components/charts";
import { AccountingError, Dec, LOAD_A, LOAD_B, type LoadInput, loadEconomics, money, num, reconcileReceipt } from "@/lib/accounting";
import { CSV_TEMPLATE, type LoadRow, MAX_BYTES, type Problem, parseLoads } from "@/lib/loadcsv";

type Form = Record<"offered_revenue" | "loaded_miles" | "empty_miles" | "variable_cost_per_mile" | "fixed_allocation" | "fuel_surcharge", string> & { surcharge_included: boolean };
const toForm = (l: LoadInput) => l as unknown as Form;
const FIELDS: { key: keyof Omit<Form, "surcharge_included">; label: string; hint?: string }[] = [
  { key: "offered_revenue", label: "Offer ($)", hint: "The amount quoted" }, { key: "loaded_miles", label: "Loaded miles", hint: "Miles with cargo on board" }, { key: "empty_miles", label: "Empty miles", hint: "Miles to reach the load" },
  { key: "variable_cost_per_mile", label: "Variable cost per mile ($)", hint: "Fuel, tires, driver pay by the mile" }, { key: "fixed_allocation", label: "Fixed cost share ($)", hint: "This load’s share of bills that come anyway" }, { key: "fuel_surcharge", label: "Fuel surcharge ($)", hint: "Optional" },
];
type Result = ReturnType<typeof loadEconomics>;
const run = (f: LoadInput): { r: Result | null; error: string | null } => { try { return { r: loadEconomics(f), error: null }; } catch (e) { if (e instanceof AccountingError) return { r: null, error: e.message }; throw e; } };
const pct = (d: Dec | null) => (d ? `${d.fixed(2)}%` : "Not defined");
const ROWS: { label: string; get: (r: Result) => string; strong?: boolean; help: string }[] = [
  { label: "Revenue", get: (r) => money(r.revenue), help: "The offer, plus any surcharge billed on top" }, { label: "Total miles", get: (r) => num(r.totalMiles), help: "Loaded plus empty" }, { label: "Empty share", get: (r) => pct(r.emptySharePercent), help: "Empty miles ÷ total miles" },
  { label: "Revenue per loaded mile", get: (r) => money(r.revenuePerLoadedMile), help: "Revenue ÷ loaded miles" }, { label: "Revenue per total mile", get: (r) => money(r.revenuePerTotalMile), help: "Revenue ÷ all miles" }, { label: "Variable cost", get: (r) => money(r.variableCost), help: "Cost per mile × all miles" },
  { label: "Contribution before fixed cost", get: (r) => money(r.contribution), strong: true, help: "Revenue − variable cost" }, { label: "Fixed cost share", get: (r) => money(r.fixedAllocation), help: "An allocation, not a bill for this load" }, { label: "Total modeled cost", get: (r) => money(r.totalCost), help: "Variable cost + fixed share" }, { label: "Modeled surplus", get: (r) => money(r.surplus), strong: true, help: "Contribution − fixed share" },
];

export function Workbench() {
  const [a, setA] = useState<Form>(toForm(LOAD_A)), [b, setB] = useState<Form>(toForm(LOAD_B));
  const A = useMemo(() => run(a), [a]), B = useMemo(() => run(b), [b]);
  const diff = A.r?.surplus && B.r?.surplus ? B.r.surplus.sub(A.r.surplus) : null;
  const both = (k: keyof Form, v: string) => { setA((f) => ({ ...f, [k]: v })); setB((f) => ({ ...f, [k]: v })); };
  const curve = (f: Form) => [0, 25, 50, 75, 100, 125, 150, 175, 200].map((m) => [m, run({ ...f, empty_miles: String(m) }).r?.surplus?.toNumber() ?? null] as [number, number | null]);
  const exportCsv = () => downloadBlob("fictional-load-comparison.csv", new Blob([toCsv(["measure", "load_a", "load_b", "how_it_is_calculated"], ROWS.map((r) => [r.label, A.r ? r.get(A.r) : "", B.r ? r.get(B.r) : "", r.help]))], { type: "text/csv" }));
  return (
    <div className="space-y-5">
      <Card>
        <CardTitle sub="Change any number. The math is exact to the cent and runs in your browser." action={<><Button size="sm" onClick={exportCsv} disabled={!A.r || !B.r}><Download size={14} aria-hidden />Download</Button><Button size="sm" onClick={() => { setA(toForm(LOAD_A)); setB(toForm(LOAD_B)); }}><RotateCcw size={14} aria-hidden />Reset</Button></>}>Which load leaves more? <SyntheticBadge label="Fictional loads" /></CardTitle>
        <div className="grid gap-4 lg:grid-cols-2">{([["Load A", a, setA, A], ["Load B", b, setB, B]] as const).map(([name, f, setF, res]) => (
          <fieldset key={name} className="rounded-lg border border-line p-4"><legend className="px-1 font-semibold">{name}</legend>
            <div className="grid gap-3 sm:grid-cols-2">{FIELDS.map((x) => <Field key={x.key} label={x.label} hint={x.hint} htmlFor={`${name}-${x.key}`}><input id={`${name}-${x.key}`} inputMode="decimal" className={cx(inputClass, "num")} value={f[x.key]} onChange={(e) => setF((o) => ({ ...o, [x.key]: e.target.value }))} /></Field>)}</div>
            <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.surcharge_included} onChange={(e) => setF((o) => ({ ...o, surcharge_included: e.target.checked }))} /><span>The offer already includes the surcharge <span className="text-muted">(so it is not added again)</span></span></label>
            {res.error && <p role="alert" className="mt-2 text-sm text-danger">Check the numbers: {res.error}.</p>}
            {res.r && res.r.missing.length > 0 && <p className="mt-2 text-sm text-caution">Missing: {res.r.missing.join(", ")}. The surplus is left undefined. A blank is not zero.</p>}
          </fieldset>))}</div>
        <div className="mt-4 overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Result for both loads</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1.5 pr-3">Measure</th><th scope="col" className="py-1.5 pr-4 text-right">Load A</th><th scope="col" className="py-1.5 pr-4 text-right">Load B</th><th scope="col" className="py-1.5">How it is calculated</th></tr></thead>
          <tbody>{ROWS.map((r) => <tr key={r.label} className={cx("border-t border-line", r.strong && "font-semibold")}><th scope="row" className="py-1.5 pr-3 text-left font-[inherit]">{r.label}</th><td className="num py-1.5 pr-4 text-right">{A.r ? r.get(A.r) : "—"}</td><td className="num py-1.5 pr-4 text-right">{B.r ? r.get(B.r) : "—"}</td><td className="py-1.5 font-normal text-muted">{r.help}</td></tr>)}</tbody></table></div>
        {diff && <p role="status" aria-live="polite" className="mt-3 rounded-lg bg-surface-2 p-3">{diff.isZero() ? "Both loads leave the same modeled surplus." : <>Load {diff.cmp(Dec.ZERO) > 0 ? "B" : "A"} leaves <strong className="num">{money(diff.cmp(Dec.ZERO) > 0 ? diff : Dec.ZERO.sub(diff))}</strong> more in this model.</>} This is a teaching model. It leaves out tolls, waiting time and tax, and it is not advice to take or refuse a load.</p>}
      </Card>

      <Card>
        <CardTitle sub="At the same empty miles the higher offer always leaves more. Fewer empty miles is what lets the lower offer win.">What if the empty miles or the costs change?</CardTitle>
        <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="no-print space-y-4 text-sm">
            {([["Load A: empty miles", a.empty_miles, 0, 200, 5, (v: string) => setA((f) => ({ ...f, empty_miles: v }))], ["Load B: empty miles", b.empty_miles, 0, 200, 5, (v: string) => setB((f) => ({ ...f, empty_miles: v }))], ["Both: variable cost per mile ($)", a.variable_cost_per_mile, 0.5, 3, 0.05, (v: string) => both("variable_cost_per_mile", Number(v).toFixed(2))]] as const).map(([l, v, min, max, st, on]) => (
              <label key={l} className="block"><span className="flex justify-between gap-2"><span className="font-medium">{l}</span><output className="num">{v || "blank"}</output></span><input type="range" className="mt-1 w-full accent-[var(--accent)]" min={min} max={max} step={st} value={Number(v) || 0} onChange={(e) => on(e.target.value)} /></label>))}
          </div>
          <LineChart title="Modeled surplus by empty miles" unit="$" xName="Empty miles" series={[{ name: "Load A offer", slot: 0, data: curve(a) }, { name: "Load B offer", slot: 1, data: curve(b) }]} height={260} source="Synthetic teaching example" />
        </div>
      </Card>
      <Importer />
      <MockProcess />
    </div>
  );
}

function Importer() {
  const [rows, setRows] = useState<LoadRow[]>([]), [problems, setProblems] = useState<Problem[]>([]), [name, setName] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  async function read(f: File | undefined) {
    if (!f) return;
    setName(f.name);
    if (f.size > MAX_BYTES) { setRows([]); setProblems([{ row: 0, column: "file", message: "The file is larger than 100 KB." }]); return; }
    const r = parseLoads(await f.text()); setRows(r.rows); setProblems(r.problems);
    if (input.current) input.current.value = "";
  }
  const results = rows.map((r) => ({ r, x: loadEconomics({ ...r, variable_cost_per_mile: r.variable_cost_per_mile || null, fixed_allocation: r.fixed_allocation || null, surcharge_included: r.surcharge_included !== "no" }) }));
  return (
    <Card>
      <CardTitle sub="Practice with a spreadsheet of made-up loads. The file stays in this browser tab: it is not uploaded, saved or put in a shared link.">Import a practice file</CardTitle>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => downloadBlob("fictional-loads-template.csv", new Blob([CSV_TEMPLATE], { type: "text/csv" }))}><Download size={14} aria-hidden />Get the template</Button>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-transparent bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]"><Upload size={14} aria-hidden />Choose a CSV file<input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => read(e.target.files?.[0])} /></label>
        {name && <Button variant="ghost" onClick={() => { setRows([]); setProblems([]); setName(null); }}>Clear</Button>}
      </div>
      <div role="status" aria-live="polite" className="mt-3">
        {problems.length > 0 && <Callout tone="danger" title={`Nothing was imported. ${problems.length} ${problems.length === 1 ? "problem" : "problems"} to fix.`}><ul className="mt-1 list-disc space-y-0.5 pl-5">{problems.slice(0, 20).map((p, i) => <li key={i}>{p.row ? `Row ${p.row}, ` : ""}<code>{p.column}</code>: {p.message}</li>)}</ul></Callout>}
        {rows.length > 0 && <p className="text-sm"><Badge tone="positive">Imported</Badge> {rows.length} fictional {rows.length === 1 ? "load" : "loads"} from {name}.</p>}
      </div>
      {results.length > 0 && <>
        <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Imported fictional loads</caption><thead className="text-left text-xs text-muted"><tr>{["Load", "Revenue", "Adjustment", "Total miles", "Empty share", "Contribution", "Surplus"].map((h, i) => <th key={h} scope="col" className={cx("py-1.5 pr-3", i > 0 && "text-right")}>{h}</th>)}</tr></thead>
          <tbody>{results.map(({ r, x }) => <tr key={r.load_ref} className="border-t border-line"><th scope="row" className="py-1.5 pr-3 text-left font-mono text-xs">{r.load_ref}</th>{[money(x.revenue), x.adjustment.isZero() ? "none" : `${money(x.adjustment)} (${r.adjustment_reason})`, num(x.totalMiles), pct(x.emptySharePercent), money(x.contribution), money(x.surplus)].map((v, i) => <td key={i} className="num py-1.5 pr-3 text-right">{v}</td>)}</tr>)}</tbody></table></div>
        <div className="mt-3"><BarChart title="Modeled surplus, imported loads" unit="$" labels categories={results.map(({ r }) => r.load_ref)} series={[{ name: "Surplus", slot: 0, data: results.map(({ x }) => x.surplus?.toNumber() ?? null) }]} height={220} source="Your fictional practice file" /></div></>}
      <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-accent">What the file may contain</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted"><li>Only the columns in the template. Names, phone numbers, plates, license numbers, customers and locations are refused.</li><li>References must start with FICTIONAL-.</li><li>Miles and U.S. dollars only. No negative miles or costs, no formulas, no repeated references.</li><li>A signed correction goes in “adjustment” with a reason, so it is never hidden in another number.</li><li>If one row is wrong, nothing is imported.</li></ul></details>
    </Card>
  );
}

const STEPS = [
  { key: "offer", title: "Offer received", text: "A fictional offer arrives: $1,800 for 600 loaded miles.", action: "Send to a person for review" },
  { key: "review", title: "A person reviews it", text: "The model shows a $550.00 surplus. The model does not decide. A person checks the terms, the equipment and the driver’s hours.", action: "Reviewer accepts" },
  { key: "accepted", title: "Accepted", text: "The agreement is written down. Only now does planning begin.", action: "Goods delivered" },
  { key: "delivered", title: "Delivered", text: "The goods arrive. The miles are done, but the paperwork is not.", action: "Receipt filed" },
  { key: "documented", title: "Paperwork complete", text: "The signed receipt is on file. It supports $1,750.00.", action: "Compare with the invoice" },
  { key: "reconciled", title: "Totals compared", text: "", action: "" },
];
function MockProcess() {
  const [i, setI] = useState(0), [log, setLog] = useState<string[]>(["Offer received"]);
  const st = STEPS[i], rec = reconcileReceipt("1750", "1800");
  return (
    <Card>
      <CardTitle sub="A practice run of the paperwork. Nothing is booked, sent or assigned." action={<Button size="sm" onClick={() => { setI(0); setLog(["Offer received"]); }}><RotateCcw size={14} aria-hidden />Start again</Button>}>From offer to reconciliation <SyntheticBadge label="Practice only" /></CardTitle>
      <ol className="flex flex-wrap gap-1.5" aria-label="Progress">{STEPS.map((x, k) => <li key={x.key} aria-current={k === i ? "step" : undefined} className={cx("rounded-full border px-2.5 py-1 text-xs font-medium", k === i ? "border-transparent bg-accent text-accent-fg" : k < i ? "border-accent text-fg" : "border-line text-muted")}>{k + 1}. {x.title}</li>)}</ol>
      <div className="mt-3 rounded-lg bg-surface-2 p-4" role="status" aria-live="polite">
        <h3 className="font-semibold">{st.title}</h3>
        <p className="mt-1 text-sm">{st.key === "reconciled" ? <>The receipt supports {money(rec.versions[0])} and the invoice asks for {money(rec.versions[1])}. The difference is {money(rec.difference)}. Both versions are kept and an independent reviewer looks at them. Automatic payment change: {money(rec.financialChange)}.</> : st.text}</p>
        {st.action && <div className="mt-3 flex flex-wrap gap-2"><Button variant="primary" onClick={() => { setI(i + 1); setLog((l) => [...l, STEPS[i + 1].title]); }}>{st.action}</Button>{st.key === "review" && <Button onClick={() => { setI(0); setLog(["Offer declined by the reviewer", "Offer received"]); }}>Reviewer declines</Button>}</div>}
      </div>
      <p className="mt-2 text-xs text-muted">Log: {log.join(" → ")}</p>
    </Card>
  );
}
