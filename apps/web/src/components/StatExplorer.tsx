"use client";
import { useMemo, useRef } from "react";
import Link from "next/link";
import type { ObservationRow } from "@atlas/types";
import { Badge, Callout, Card, CardTitle, EmptyState, ErrorState, Loading, Select, buttonClass, formatPeriod, unitWords, cx } from "@atlas/ui";
import { useApi } from "@/lib/client";
import { useUrlState } from "@/lib/urlstate";
import { BarChart, LineChart } from "./charts";
import { ObsTable } from "./tables";

type Metric = { slug: string; name: string; definition: string; unit: string; domain: string; panel: string; measure_type: string | null; geographic_basis: string | null; time_basis: string | null; methodology: string | null; limitations: string | null; observations: number; entities: { key: string; label: string }[]; levels: string[]; periods: string[] };
type Obs = { count: number; truncated: boolean; rows: ObservationRow[]; provenance: Record<string, any> };
const MAX_SERIES = 6;

const GROUP_LABEL: Record<string, string> = { fafmode: "Mode", sctg: "Commodity", band: "Distance", trade: "Domestic or foreign", ntd: "Service type", ntdgroup: "Service group", naics: "Industry", soc: "Occupation", series: "Series", service: "Service", mode: "Mode", ghg: "Source", sector: "Sector" };
const GROUP_ORDER = ["fafmode", "sctg", "band", "trade"];
const groupOf = (k: string) => k.split(":")[0];

/** Explore national observations for one set of measures. Datasets, units and measures are never mixed in one chart. */
export function StatExplorer({ panels, slugs, exclude = [], defaultMetric, emptyHint }: { panels: string[]; slugs?: string[]; exclude?: string[]; defaultMetric?: string; emptyHint?: string }) {
  const [s, set] = useUrlState({ metric: "", dataset: "", series: "", group: "", from: "", to: "", view: "" });
  const slots = useRef(new Map<string, number>());
  const mine = (m: Metric) => (slugs ? slugs.includes(m.slug) : panels.includes(m.panel)) && !exclude.includes(m.slug);
  const metrics = useApi<{ metrics: Metric[] }>("/metrics");
  const avail = useMemo(() => (metrics.data?.metrics ?? []).filter((m) => mine(m) && m.observations > 0), [metrics.data]);
  const unavailable = useMemo(() => (metrics.data?.metrics ?? []).filter((m) => mine(m) && m.observations === 0), [metrics.data]);
  const metric = avail.find((m) => m.slug === s.metric) ?? avail.find((m) => m.slug === defaultMetric) ?? avail[0];
  const obs = useApi<Obs>(metric ? `/observations?metric=${metric.slug}&region=US&limit=5000` : null);

  const datasets = useMemo(() => Array.from(new Set((obs.data?.rows ?? []).map((r) => r.dataset))), [obs.data]);
  const dataset = datasets.includes(s.dataset) ? s.dataset : datasets.slice().sort((a, b) => count(obs.data!.rows, b) - count(obs.data!.rows, a))[0];
  const all = useMemo(() => (obs.data?.rows ?? []).filter((r) => r.dataset === dataset), [obs.data, dataset]);
  const groups = useMemo(() => Array.from(new Set(all.map((r) => groupOf(r.entity_key)))).sort((a, b) => (GROUP_ORDER.indexOf(a) + 1 || 9) - (GROUP_ORDER.indexOf(b) + 1 || 9)), [all]);
  const grp = groups.includes(s.group) ? s.group : groups[0];
  const rows = useMemo(() => all.filter((r) => groupOf(r.entity_key) === grp), [all, grp]);
  const entities = useMemo(() => { const m = new Map<string, string>(); for (const r of rows) m.set(r.entity_key, r.entity_label ?? r.entity_key);
    const size = (k: string) => rows.filter((r) => r.entity_key === k).at(-1)?.value ?? -1;
    return [...m.entries()].sort((a, b) => Number(/:total$|^naics:48-49$/.test(b[0])) - Number(/:total$|^naics:48-49$/.test(a[0])) || size(b[0]) - size(a[0])); }, [rows]);
  const chosen = s.series ? s.series.split(",").filter((k) => entities.some(([e]) => e === k)) : [];
  const active = chosen.length ? chosen : entities.slice(0, Math.min(4, entities.length)).map(([k]) => k);
  const every = Array.from(new Set(rows.map((r) => r.period))).sort();
  const from = every.includes(s.from) ? s.from : every[0], to = every.includes(s.to) && s.to >= from ? s.to : every[every.length - 1];
  const raw = rows.filter((r) => active.includes(r.entity_key) && r.period >= from && r.period <= to);
  const periods = Array.from(new Set(raw.map((r) => r.period))).sort();
  // A change view compares each series with its own first shown value. It is offered only where a percentage of the unit makes sense.
  const canChange = !!metric && metric.unit !== "percent" && periods.length > 1, change = canChange && s.view === "change";
  const first = new Map(active.map((k) => [k, raw.find((r) => r.entity_key === k && r.period === periods[0])?.value ?? null]));
  const shown = change ? raw.map((r) => { const b = first.get(r.entity_key); return { ...r, unit: "percent change", value: r.value === null || !b ? null : (r.value / b - 1) * 100 }; }) : raw;
  const unit = change ? "percent change" : metric?.unit ?? "";
  const prov = dataset ? obs.data?.provenance[dataset] : null;
  const toggle = (k: string) => { const next = active.includes(k) ? active.filter((x) => x !== k) : [...active, k].slice(-MAX_SERIES); set({ series: next.join(",") }); };

  if (metrics.loading) return <Loading label="Loading metrics" />;
  if (metrics.error) return <ErrorState message={metrics.error} onRetry={metrics.reload} />;
  if (!metric) return <EmptyState title="No statistics are loaded for this module">{emptyHint ?? "Load a dataset with the ingestion commands described in Sources and Methods."}</EmptyState>;
  const src = prov ? `${prov.source.publisher ?? prov.source.name}, ${prov.dataset.name} (retrieved ${prov.version.retrieved_at})` : undefined;
  // A series keeps the colour it was first given while it is shown, so adding or removing another never repaints it.
  for (const k of [...slots.current.keys()]) if (!active.includes(k)) slots.current.delete(k);
  for (const k of active) if (!slots.current.has(k)) { const used = new Set(slots.current.values()); slots.current.set(k, [0, 1, 2, 3, 4, 5, 6, 7].find((n) => !used.has(n)) ?? 0); }
  const slotOf = (k: string) => slots.current.get(k) ?? 0;

  return (
    <div className="space-y-5">
      <Card className="no-print">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Select label="Measure" value={metric.slug} onChange={(v) => set({ metric: v, dataset: "", series: "", group: "", from: "", to: "", view: "" })} options={avail.map((m) => ({ value: m.slug, label: `${m.name} (${unitWords(m.unit)})` }))} />
          {datasets.length > 1 && <Select label="Dataset (never mixed)" value={dataset} onChange={(v) => set({ dataset: v, series: "" })} options={datasets.map((d) => ({ value: d, label: obs.data?.provenance[d]?.dataset.name ?? d }))} />}
          {groups.length > 1 && <Select label="Break down by" value={grp} onChange={(v) => set({ group: v, series: "" })} options={groups.map((g) => ({ value: g, label: GROUP_LABEL[g] ?? g }))} />}
          {every.length > 3 && <Select label="From" value={from} onChange={(v) => set({ from: v })} options={every.filter((p) => p <= to).map((p) => ({ value: p, label: formatPeriod(p) }))} />}
          {every.length > 3 && <Select label="To" value={to} onChange={(v) => set({ to: v })} options={every.filter((p) => p >= from).map((p) => ({ value: p, label: formatPeriod(p) }))} />}
          {canChange && <Select label="Show" value={change ? "change" : "value"} onChange={(v) => set({ view: v === "change" ? "change" : "" })} options={[{ value: "value", label: `Values (${unitWords(metric.unit)})` }, { value: "change", label: `Percent change since ${formatPeriod(periods[0])}` }]} />}
        </div>
        <p className="mt-3 text-sm text-muted"><span className="font-medium text-fg">{metric.name}.</span> {metric.definition}{metric.limitations ? ` ${metric.limitations}` : ""}</p>
        {entities.length > 1 && (
          <div role="group" aria-label="Series" className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Series (up to {MAX_SERIES})</span>
            {entities.map(([k, label]) => <button key={k} type="button" aria-pressed={active.includes(k)} onClick={() => toggle(k)} className={cx("rounded-full border px-2.5 py-1 text-xs font-medium", active.includes(k) ? "border-transparent bg-accent text-accent-fg" : "border-line bg-surface text-muted hover:text-fg")}>{label}</button>)}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle sub={`United States · ${formatPeriod(periods[0] ?? "")}${periods.length > 1 ? ` to ${formatPeriod(periods[periods.length - 1])}` : ""} · ${unitWords(unit)}`}
          action={<><a className={buttonClass("secondary", "sm")} href={`/api/v1/observations?metric=${metric.slug}&region=US&dataset=${dataset}&format=csv&limit=5000`} download>Download all as CSV</a>
            {metric.levels.includes("state") && <Link className={buttonClass("secondary", "sm")} href={`/atlas?metric=${metric.slug}`}>See by state</Link>}</>}>{metric.name}</CardTitle>
        {obs.loading && !obs.data ? <Loading rows={2} /> : obs.error ? <ErrorState message={obs.error} onRetry={obs.reload} /> : shown.length === 0 ? <p className="py-8 text-center text-sm text-muted">No observations for this selection.</p>
          : periods.length > 3
            ? <LineChart title={`${metric.name}, United States`} unit={unit} source={src} zeroBased={!change && !metric.unit.startsWith("index")} series={active.map((k) => ({ name: entities.find(([e]) => e === k)?.[1] ?? k, slot: slotOf(k), data: shown.filter((r) => r.entity_key === k).map((r) => [r.period, r.value] as [string, number | null]) }))} />
            : <BarChart horizontal={active.length > 4} title={`${metric.name}, United States`} unit={unit} source={src} categories={active.map((k) => entities.find(([e]) => e === k)?.[1] ?? k)}
                series={periods.map((p, i) => ({ name: p, slot: i, data: active.map((k) => shown.find((r) => r.entity_key === k && r.period === p)?.value ?? null) }))} />}
        {obs.data?.truncated && <p className="mt-2 text-xs text-caution">Showing the first 5,000 observations.</p>}
      </Card>

      {prov && (
        <Card>
          <CardTitle>Source, methodology and limitations</CardTitle>
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <p><span className="font-medium">Source. </span><a className="link" href={prov.source.url} target="_blank" rel="noreferrer noopener">{prov.source.name}</a> — {prov.source.publisher}</p>
              <p><span className="font-medium">Dataset. </span>{prov.dataset.name}, version {prov.version.label}. Retrieved {prov.version.retrieved_at}; last verified {prov.version.last_verified ?? "not yet verified"}.</p>
              {prov.dataset.coverage && <p><span className="font-medium">Coverage. </span>{prov.dataset.coverage}</p>}
              <p><span className="font-medium">Updated. </span>{prov.dataset.update_frequency ?? "Irregularly"}</p>
              <p><span className="font-medium">Terms of use. </span>{prov.source.license}</p>
            </div>
            <div className="space-y-2">
              {(prov.dataset.methodology || metric.methodology) && <p><span className="font-medium">Methodology. </span>{prov.dataset.methodology ?? metric.methodology}</p>}
              <p><span className="font-medium">How it is counted. </span>{[metric.measure_type, metric.geographic_basis, metric.time_basis].filter(Boolean).join(" · ") || "See the source."}</p>
              <p><span className="font-medium">Limitations. </span>{[metric.limitations, prov.dataset.limitations].filter(Boolean).join(" ") || "None recorded."}</p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardTitle sub="Each observation keeps its own period and source flag. Missing values are labeled, never shown as zero.">Observations</CardTitle>
        <ObsTable caption={`${metric.name} observations`} rows={[...shown].reverse().map((r) => ({ label: r.entity_label ?? r.entity_key, period: r.period, value: r.value, unit: r.unit, suppression_status: r.suppression_status, quality_flag: r.quality_flag }))} />
      </Card>

      {unavailable.length > 0 && <Callout tone="caution" title="Registered but not loaded">{unavailable.map((m) => m.name).join("; ")}. These indicators are defined in the data dictionary but have no verified observations in this database, so nothing is shown for them.</Callout>}
    </div>
  );
}
const count = (rows: ObservationRow[], d: string) => rows.filter((r) => r.dataset === d).length;
