import Link from "next/link";
import type { Metadata } from "next";
import type { Kpi } from "@atlas/types";
import { Badge, Callout, Card, CardTitle, NotAvailableCard, SourceList, StatCard, formatValue } from "@atlas/ui";
import { LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { Tour } from "@/components/Tour";
import { api } from "@/lib/api";
import { getObs, sourceLine, toSeries } from "@/lib/series";

export const metadata: Metadata = { title: "National Overview", description: "Freight, passengers, infrastructure and the economy at a glance, each with its unit, period and source." };
const GROUPS: [string, string][] = [["Freight", "Goods, counted by weight, distance and value"], ["Passengers", "People, counted by boardings and distance"], ["Infrastructure and service", "Roads used, service supplied and places reached"], ["Economy", "Jobs, output, equipment, fuel and emissions"]];
export default async function Overview() {
  const [o, freight, transit, tsi, jobs] = await Promise.all([api<{ sector: any; kpis: Kpi[]; not_available: { label: string; reason: string; steps?: string }[]; coverage: any; datasets: any[] }>("/overview"),
    getObs("metric=freight-tons&region=US&limit=2000"), getObs("metric=transit-boardings-monthly&region=US&limit=3000"), getObs("metric=transportation-services-index&region=US&limit=3000"), getObs("metric=employment-monthly&region=US&limit=3000")]);
  const s = (r: typeof freight) => sourceLine(Object.values(r.provenance)[0]), c = o.coverage;
  return (
    <div className="space-y-6">
      <PageHeader title="National Overview" crumbs={crumbsFor("/overview")} badges={<><Badge>{c.metrics_loaded} measures</Badge><Badge>{c.observations.toLocaleString()} dated values</Badge><Badge>{c.datasets_loaded} datasets</Badge></>} description={<>How does the country move? Four groups of numbers, each with its own unit. Open <em>Definition and source</em> on any card to see what it covers.</>} />
      <Tour />
      <Card id="tour-sector"><h2 className="text-base font-semibold">What is this sector?</h2><p className="mt-1 max-w-[80ch]">{o.sector.description}</p><p className="mt-2 text-sm text-muted">Sector Risk Management Agencies: {o.sector.srma}</p></Card>
      {GROUPS.map(([g, sub], i) => { const ks = o.kpis.filter((k) => k.group === g); return ks.length ? <section key={g} aria-labelledby={`g-${i}`} id={i === 0 ? "tour-kpis" : undefined}><h2 id={`g-${i}`} className="text-lg font-semibold">{g}</h2><p className="mb-2 text-sm text-muted">{sub}</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{ks.map((k) => <StatCard key={k.id} kpi={k} />)}</div></section> : null; })}
      <Callout title="There is no overall score">Tons, boardings and dollars cannot be added into one number that says how transportation is doing. Read each group on its own.</Callout>
      <div className="grid gap-5 xl:grid-cols-2" id="tour-charts">
        <Card><CardTitle sub="Modeled tons, all modes. United States." action={<Link className="link text-sm" href="/statistics?metric=freight-tons">Explore</Link>}>Freight weight</CardTitle><LineChart title="Freight tons, all modes" unit="thousand short tons" zeroBased series={toSeries(freight.rows, "entity_key", undefined, ["fafmode:total"])} source={s(freight)} /></Card>
        <Card><CardTitle sub="Unlinked passenger trips each month. United States." action={<Link className="link text-sm" href="/passengers">Passenger journey</Link>}>Transit boardings</CardTitle><LineChart title="Monthly transit boardings" unit="unlinked passenger trips" zeroBased series={toSeries(transit.rows, "entity_key", undefined, ["ntdgroup:total"])} source={s(transit)} /></Card>
        <Card><CardTitle sub="Index, year 2000 = 100, seasonally adjusted. An index shows change, not size." action={<Link className="link text-sm" href="/statistics?metric=transportation-services-index">Explore</Link>}>For-hire transportation services</CardTitle><LineChart title="Transportation Services Index" unit="index (2000 = 100)" series={toSeries(tsi.rows, "entity_key")} source={s(tsi)} /></Card>
        <Card><CardTitle sub="Monthly jobs in transportation and warehousing. United States." action={<Link className="link text-sm" href="/workforce">Workforce</Link>}>Jobs</CardTitle><LineChart title="Transportation and warehousing jobs" unit="jobs" zeroBased series={toSeries(jobs.rows, "entity_key", undefined, ["naics:48-49"])} source={s(jobs)} /></Card>
      </div>
      <section aria-labelledby="na"><h2 id="na" className="text-lg font-semibold">What we could not check</h2><p className="mb-3 text-sm text-muted">These figures belong here, but no verified value is loaded. They are missing, not zero.</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{o.not_available.map((n) => <NotAvailableCard key={n.label} label={n.label} reason={n.reason} steps={n.steps} />)}</div></section>
      <Card><CardTitle sub="Loaded from official files and dated" action={<Link className="link text-sm" href="/sources">Sources and methods</Link>}>Where the numbers come from</CardTitle><ul className="grid gap-x-6 text-sm sm:grid-cols-2">{o.datasets.map((d) => <li key={d.slug} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 border-b border-line/60 py-1.5"><span className="min-w-0">{d.name}</span>{d.loaded ? <Badge tone="positive">{formatValue(d.row_count, undefined, { compact: false })} rows, {d.retrieved_at}</Badge> : <Badge tone="caution">Not loaded</Badge>}</li>)}</ul><div className="mt-4"><SourceList sources={o.sector.sources} title="Sector definition" /></div></Card>
    </div>
  );
}
