"use client";
import { useMemo } from "react";
import type { AtlasRow, Observation } from "@atlas/types";
import { Button, Callout, Card, CardTitle, DataTable, EmptyState, ErrorState, Loading, ProvenanceDetails, Select, buttonClass, formatPeriod, formatValue, suppressionLabel, unitLabel } from "@atlas/ui";
import { ChoroplethMap, downloadBlob, toCsv } from "@atlas/visualizations";
import { LineChart } from "@/components/charts";
import { useApi } from "@/lib/client";
import { useUrlState } from "@/lib/urlstate";

type Layer = { metric: string; name: string; unit: string; panel: string; definition: string; limitations: string | null; geographic_basis: string | null; periods: string[]; entities: { key: string; label: string }[] };
type Data = { metric: any; period: string; entity: { key: string; label: string }; rows: AtlasRow[]; national: AtlasRow | null; coverage: string | null; provenance: any; diverging: boolean };
type Side = { value: number | null; suppression_status: string; share_of_us_percent: number | null };
type Cmp = { a: { code: string; name: string }; b: { code: string; name: string }; note: string; rows: { metric: string; name: string; panel: string; unit: string; entity: { key: string; label: string }; period: string; a: Side; b: Side; geographic_basis: string | null; dataset: string }[] };
const PANELS: [string, string][] = [["freight", "Freight"], ["passenger", "Passengers"], ["infrastructure", "Infrastructure and service"], ["economic", "Economy and jobs"]];
const DEFAULTS: Record<string, string> = { "freight-tons": "fafmode:total", "freight-value": "fafmode:total", "freight-ton-miles": "fafmode:total", "transit-boardings": "ntd:total" };
const missingText = (s: string) => suppressionLabel(s) || "Not available";

export function AtlasExplorer() {
  const [s, set] = useUrlState({ metric: "freight-tons", entity: "", period: "", base: "", state: "", a: "13", b: "US", panel: "freight" });
  const opts = useApi<{ layers: Layer[]; geography: string }>("/atlas/options");
  const layer = opts.data?.layers.find((l) => l.metric === s.metric) ?? opts.data?.layers[0];
  const metric = layer?.metric ?? "";
  const total = layer?.entities.find((e) => e.key === DEFAULTS[metric] || /:total$|^naics:48-49$/.test(e.key))?.key;
  const entity = layer?.entities.some((e) => e.key === s.entity) ? s.entity : total ?? layer?.entities[0]?.key ?? "";
  const periods = layer?.periods ?? [];
  const period = periods.includes(s.period) ? s.period : periods[periods.length - 1] ?? "";
  const base = periods.includes(s.base) && s.base < period ? s.base : "";
  const data = useApi<Data>(layer && period ? `/atlas/data?metric=${metric}&entity=${encodeURIComponent(entity)}&period=${encodeURIComponent(period)}${base ? `&base_period=${encodeURIComponent(base)}` : ""}` : null);
  const region = useApi<any>(s.state ? `/atlas/region/${s.state}` : null);
  const states = useMemo(() => (data.data?.rows ?? []).map((r) => ({ value: r.code, label: r.name })).sort((x, y) => x.label.localeCompare(y.label)), [data.data]);

  if (opts.loading) return <Loading label="Loading the map" />;
  if (opts.error || !opts.data) return <ErrorState message={opts.error ?? "No map layers are available"} onRetry={opts.reload} />;
  if (!layer) return <EmptyState title="No state figures are loaded">Load the data with the commands in the README.</EmptyState>;
  const d = data.data, unit = d?.metric.unit ?? layer.unit, missing = d ? d.rows.filter((r) => r.value === null).length : 0;
  const label = d ? `${d.metric.name}: ${d.entity.label}, ${base ? `${formatPeriod(base)} to ` : ""}${formatPeriod(period)}` : "";

  return (
    <div className="space-y-5">
      <Card className="no-print">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted">Measure
            <select className="w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm font-normal text-fg" value={metric} onChange={(e) => set({ metric: e.target.value, entity: "", period: "", base: "" })}>
              {PANELS.map(([p, l]) => { const ls = opts.data!.layers.filter((x) => x.panel === p); return ls.length ? <optgroup key={p} label={l}>{ls.map((x) => <option key={x.metric} value={x.metric}>{x.name}</option>)}</optgroup> : null; })}
            </select></label>
          {layer.entities.length > 1 && <Select label="Which part" value={entity} onChange={(v) => set({ entity: v })} options={layer.entities.map((e) => ({ value: e.key, label: e.label }))} />}
          <Select label="Period" value={period} onChange={(v) => set({ period: v })} options={periods.map((p) => ({ value: p, label: formatPeriod(p) }))} />
          {periods.length > 1 && <Select label="Show" value={base} onChange={(v) => set({ base: v })} options={[{ value: "", label: "The value" }, ...periods.filter((p) => p < period).map((p) => ({ value: p, label: `Percent change since ${formatPeriod(p)}` }))]} />}
        </div>
        <p className="mt-3 text-sm text-muted"><span className="font-medium text-fg">{layer.name}.</span> {layer.definition} {layer.geographic_basis && <><span className="font-medium text-fg">Where it is counted:</span> {layer.geographic_basis}.</>}</p>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardTitle sub="Select a state for its profile" action={<Button size="sm" disabled={!d} onClick={() => d && downloadBlob(`atlas-${metric}-${period}.csv`, new Blob([toCsv(["state_fips", "state", "value", "unit", "value_status", "source_flag", "period", "part", "source", "edition", "retrieved"], d.rows.map((r) => [r.code, r.name, r.value, unit, r.suppression_status, r.quality_flag, base ? `${base} to ${period}` : period, d.entity.label, d.provenance?.source?.url ?? d.provenance?.source?.name, d.provenance?.version?.label, d.provenance?.version?.retrieved_at]))], { type: "text/csv" }))}>Download CSV</Button>}>{label || layer.name}</CardTitle>
          {data.loading && !d ? <Loading label="Loading map data" rows={2} /> : data.error ? <ErrorState message={data.error} onRetry={data.reload} />
            : d && <ChoroplethMap rows={d.rows} unit={unit} unitText={unitLabel(unit)} diverging={d.diverging} title={label} selected={s.state || null} onSelect={(c) => set({ state: c === s.state ? "" : c })} />}
          {d && <p className="mt-2 text-xs text-muted">{d.national?.value != null && <>United States: <span className="num font-medium text-fg">{formatValue(d.national.value, unit)} {unitLabel(unit)}</span>. </>}{missing > 0 && <>{missing} {missing === 1 ? "place has" : "places have"} no value here. They are gray, not zero. </>}Source: {d.provenance?.source?.publisher}, {d.provenance?.dataset?.name}.</p>}
        </Card>
        <Card aria-live="polite">
          {!s.state ? <div className="text-sm"><CardTitle>State profile</CardTitle><p className="text-muted">Select a state on the map or in the table to see its freight, passenger and economic measures.</p><Button className="mt-3" onClick={() => set({ state: "13" })}>Show Georgia</Button><p className="mt-4 text-xs text-muted">The map colors show how much activity was recorded. They say nothing about quality, risk or safety.</p></div>
            : region.loading ? <Loading label="Loading the state" rows={2} /> : region.error || !region.data ? <ErrorState message={region.error ?? "Not found"} onRetry={region.reload} /> : <RegionPanel data={region.data} onClose={() => set({ state: "" })} onCompare={() => { set({ a: s.state, b: "US" }); document.getElementById("compare")?.scrollIntoView(); }} />}
        </Card>
      </div>

      <Compare a={s.a} b={s.b} panel={s.panel} states={states} onChange={set} />

      {d && <Card><CardTitle sub="The same values as the map. Sort any column.">All states</CardTitle>
        <DataTable caption={label} rows={d.rows} pageSize={52} dense initialSort={{ key: "name", dir: "asc" }} columns={[
          { key: "name", header: "State", cell: (r) => <button type="button" className="link" onClick={() => set({ state: r.code })}>{r.name}</button>, value: (r) => r.name },
          { key: "value", header: `${d.metric.name} (${unitLabel(unit) || unit})`, align: "right", cell: (r) => r.value === null ? <span className="text-muted">{missingText(r.suppression_status)}</span> : formatValue(r.value, unit, { compact: false }), value: (r) => r.value },
          { key: "quality_flag", header: "Note" }]} /></Card>}

      {d?.provenance?.source && <Card><CardTitle>About this measure</CardTitle><div className="space-y-2 text-sm">
        <p><span className="font-medium">Source. </span><a className="link" href={d.provenance.source.url} target="_blank" rel="noreferrer noopener">{d.provenance.source.name}</a>, {d.provenance.source.publisher}. Retrieved {d.provenance.version.retrieved_at}; checked {d.provenance.version.last_verified ?? "not yet"}.</p>
        {d.coverage && <p><span className="font-medium">Coverage. </span>{d.coverage}</p>}<p><span className="font-medium">Limits. </span>{[d.metric.limitations, d.provenance.dataset.limitations].filter(Boolean).join(" ")}</p></div></Card>}
      <Callout title="States only">{opts.data.geography}</Callout>
    </div>
  );
}

function Compare({ a, b, panel, states, onChange }: { a: string; b: string; panel: string; states: { value: string; label: string }[]; onChange: (p: any) => void }) {
  const same = a === b, c = useApi<Cmp>(same ? null : `/atlas/compare?a=${a}&b=${b}`);
  const places = [{ value: "US", label: "United States" }, ...states];
  const present = PANELS.filter(([p]) => c.data?.rows.some((r) => r.panel === p));
  const active = present.some(([p]) => p === panel) ? panel : present[0]?.[0];
  const rows = c.data?.rows.filter((r) => r.panel === active) ?? [];
  const cell = (x: Side, u: string) => x.value === null ? <span className="font-normal text-muted">{missingText(x.suppression_status)}</span> : <>{formatValue(x.value, u)}{x.share_of_us_percent != null && x.share_of_us_percent < 100 && <span className="block text-xs font-normal text-muted">{x.share_of_us_percent.toFixed(1)}% of U.S.</span>}</>;
  return (
    <Card id="compare">
      <CardTitle sub="Same measure, same unit, same period on each row. There is no overall score." action={<Button size="sm" disabled={!c.data} onClick={() => c.data && downloadBlob(`compare-${a}-${b}.csv`, new Blob([toCsv(["panel", "measure", "part", "period", "unit", c.data.a.name, `${c.data.a.name} status`, c.data.b.name, `${c.data.b.name} status`, "where_counted", "dataset"], c.data.rows.map((r) => [r.panel, r.name, r.entity.label, r.period, r.unit, r.a.value, r.a.suppression_status, r.b.value, r.b.suppression_status, r.geographic_basis, r.dataset]))], { type: "text/csv" }))}>Download CSV</Button>}>Compare two places</CardTitle>
      <div className="no-print mb-3 flex flex-wrap items-end gap-3"><Select label="First place" value={a} onChange={(v) => onChange({ a: v })} options={places} /><Select label="Second place" value={b} onChange={(v) => onChange({ b: v })} options={places} /><Button onClick={() => onChange({ a: "13", b: "US" })}>Georgia and the nation</Button></div>
      {same ? <p className="text-sm text-muted">Choose two different places.</p> : c.loading && !c.data ? <Loading label="Comparing" rows={2} /> : c.error || !c.data ? <ErrorState message={c.error ?? "Not available"} onRetry={c.reload} /> : <>
        <div role="group" aria-label="Group of measures" className="no-print mb-2 flex flex-wrap gap-1.5">{present.map(([p, l]) => <button key={p} type="button" aria-pressed={p === active} onClick={() => onChange({ panel: p })} className={buttonClass(p === active ? "primary" : "secondary", "sm")}>{l}</button>)}</div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">{c.data.a.name} and {c.data.b.name}</caption><thead className="text-left text-xs text-muted"><tr><th scope="col" className="py-1.5 pr-3">Measure</th><th scope="col" className="py-1.5 pr-3">Period</th><th scope="col" className="py-1.5 pr-3 text-right">{c.data.a.name}</th><th scope="col" className="py-1.5 pr-3 text-right">{c.data.b.name}</th><th scope="col" className="py-1.5">Unit</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.metric + r.entity.key} className="border-t border-line align-top"><th scope="row" className="py-1.5 pr-3 text-left font-medium">{r.name}<span className="block text-xs font-normal text-muted">{r.entity.label}</span></th><td className="whitespace-nowrap py-1.5 pr-3">{formatPeriod(r.period)}</td><td className="num py-1.5 pr-3 text-right font-medium">{cell(r.a, r.unit)}</td><td className="num py-1.5 pr-3 text-right font-medium">{cell(r.b, r.unit)}</td><td className="py-1.5 text-muted">{unitLabel(r.unit) || r.unit}</td></tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-muted">{c.data.note}</p></>}
    </Card>
  );
}

function RegionPanel({ data, onClose, onCompare }: { data: any; onClose: () => void; onCompare: () => void }) {
  const ms: { latest: Observation; series: { period: string; value: number | null }[] }[] = data.measures;
  const main = ms.filter((m) => /:total$|^naics:48-49$/.test(m.latest.entity.key) || !m.latest.entity.key.includes(":")), list = main.length ? main : ms.slice(0, 12);
  const trend = list.find((m) => m.latest.metric.slug === "freight-tons" && m.series.length > 2) ?? list.find((m) => m.series.length > 2);
  return (
    <div>
      <div className="mb-2 flex items-start justify-between gap-2"><h2 className="text-base font-semibold">{data.region.name}</h2><Button size="sm" variant="ghost" onClick={onClose}>Close</Button></div>
      <dl className="divide-y divide-line text-sm">{list.map(({ latest: o }) => <div key={o.id} className="flex items-baseline justify-between gap-3 py-1.5"><dt className="text-muted">{o.metric.name} <span className="text-xs">({formatPeriod(o.period, o.period_type)})</span></dt><dd className="num text-right font-medium">{o.value === null ? <span className="font-normal text-muted">{missingText(o.suppression_status)}</span> : <>{formatValue(o.value, o.unit)} <span className="text-xs font-normal text-muted">{unitLabel(o.unit)}</span></>}</dd></div>)}</dl>
      {trend && <div className="mt-4"><LineChart title={`${trend.latest.metric.name}, ${data.region.name}`} unit={trend.latest.unit} height={170} zeroBased series={[{ name: trend.latest.metric.name, data: trend.series.map((p) => [p.period, p.value]) }]} /></div>}
      <Button className="mt-3" size="sm" onClick={onCompare}>Compare with the nation</Button>
      {list[0] && <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-accent">Definition and source</summary><div className="mt-2"><ProvenanceDetails o={list[0].latest} /></div></details>}
      <p className="mt-3 text-xs text-muted">{data.note}</p>
    </div>
  );
}
