import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading, formatPeriod, formatValue } from "@atlas/ui";
import { BarChart, LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";
import { getObs, sourceLine, toSeries } from "@/lib/series";

export const metadata: Metadata = { title: "Workforce", description: "Jobs, pay and occupations in transportation, with averages and medians kept apart." };
const WORK = ["employment-monthly", "employment", "average-annual-pay", "average-weekly-wage", "occupation-employment", "occupation-median-wage"];
export default async function Page() {
  const [jobs, wage, emp, pay] = await Promise.all(["employment-monthly", "occupation-median-wage", "occupation-employment", "average-annual-pay"].map((m) => getObs(`metric=${m}&region=US&limit=5000`)));
  const by = (r: typeof wage) => r.rows.filter((x) => x.value !== null).sort((a, b) => b.value! - a.value!), w = by(wage), e = by(emp), p = pay.rows.filter((x) => x.entity_key === "naics:48-49").at(-1);
  const src = (x: typeof wage) => sourceLine(Object.values(x.provenance)[0]);
  return <div className="space-y-5"><PageHeader title="Workforce" crumbs={crumbsFor("/workforce")} badges={<Badge>Bureau of Labor Statistics</Badge>} description="Who keeps goods and people moving? Look at the jobs, how many people hold them and what the middle worker earns." />
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="xl:col-span-2"><CardTitle sub="Monthly jobs on employer payrolls. United States.">Jobs over time</CardTitle><LineChart title="Monthly employment" unit={jobs.rows[0]?.unit} zeroBased series={toSeries(jobs.rows, "entity_key").slice(0, 6)} source={src(jobs)} /></Card>
      <Card><CardTitle sub={`People employed in each job, ${w[0]?.period}. United States.`}>How many people do each job?</CardTitle><BarChart title="Employment by occupation" unit={e[0]?.unit} horizontal labels height={520} categories={e.map((r) => r.entity_label ?? "")} series={[{ name: "People", slot: 0, data: e.map((r) => r.value) }]} source={src(emp)} /></Card>
      <Card><CardTitle sub={`Median yearly pay: half earn more and half earn less, ${w[0]?.period}. United States.`}>What does the middle worker earn?</CardTitle><BarChart title="Median annual wage by occupation" unit={w[0]?.unit} horizontal labels height={520} categories={w.map((r) => r.entity_label ?? "")} series={[{ name: "Median pay", slot: 0, data: w.map((r) => r.value) }]} source={src(wage)} /></Card>
    </div>
    <Callout title="Average pay and median pay are different">{p && <>Average pay in transportation and warehousing was {formatValue(p.value, p.unit, { compact: false })} in {formatPeriod(p.period)}. It is total pay divided by jobs, so a few very high salaries raise it. </>}The chart above uses the median, the middle worker. The two come from different surveys and cover different groups, so do not subtract one from the other.</Callout>
    <section aria-labelledby="ex"><h2 id="ex" className="mb-3 text-lg font-semibold">Explore jobs and pay</h2><Suspense fallback={<Loading />}><StatExplorer panels={[]} slugs={WORK} defaultMetric="employment-monthly" /></Suspense></section>
    <p className="text-sm">State figures are on the <Link className="link" href="/atlas?metric=employment&a=13&b=US">State Atlas</Link>.</p></div>;
}
