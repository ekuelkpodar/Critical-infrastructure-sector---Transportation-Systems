import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading } from "@atlas/ui";
import { BarChart, LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";
import { getObs, sourceLine, toSeries } from "@/lib/series";

export const metadata: Metadata = { title: "Economy", description: "Transportation's share of the economy, the value of its equipment and roads, and fuel prices." };
const WORK = ["employment", "average-annual-pay", "average-weekly-wage", "occupation-employment", "occupation-median-wage", "employment-monthly"];
export default async function Page() {
  const [gdp, cap, diesel, gas] = await Promise.all(["gdp-share", "transport-capital-stock", "diesel-price", "gasoline-price"].map((m) => getObs(`metric=${m}&region=US&limit=5000`)));
  const last = cap.rows.map((r) => r.period).sort().at(-1), capital = cap.rows.filter((r) => r.period === last && r.entity_key !== "series:capital-total" && r.value !== null).sort((a, b) => b.value! - a.value!);
  const src = (x: typeof gdp) => sourceLine(Object.values(x.provenance)[0]);
  return <div className="space-y-5"><PageHeader title="Economy" crumbs={crumbsFor("/economy")} badges={<Badge>Public totals</Badge>} description="What does it cost to keep everything moving, and what is it worth? Prices, output and equipment, kept in separate charts." />
    <div className="grid gap-5 xl:grid-cols-2">
      <Card><CardTitle sub="Demand for transportation-related goods and services, percent of GDP. United States.">Share of the economy</CardTitle><LineChart title="Transportation-related share of GDP" unit="percent" zeroBased series={toSeries(gdp.rows, "entity_key")} source={src(gdp)} /></Card>
      <Card><CardTitle sub={`Net value of equipment and structures, ${last}. United States.`}>What the vehicles, tracks and roads are worth</CardTitle><BarChart title={`Transportation capital stock, ${last}`} unit={capital[0]?.unit} horizontal labels categories={capital.map((r) => r.entity_label ?? r.entity_key)} series={[{ name: "Capital stock", slot: 0, data: capital.map((r) => r.value) }]} source={src(cap)} /></Card>
      <Card><CardTitle sub="Average price for on-highway diesel, current dollars. United States.">Diesel price</CardTitle><LineChart title="On-highway diesel price" unit="dollars per gallon" zeroBased series={toSeries(diesel.rows, "entity_key")} source={src(diesel)} /></Card>
      <Card><CardTitle sub="Average price for gasoline, current dollars. United States.">Gasoline price</CardTitle><LineChart title="Gasoline price" unit="dollars per gallon" zeroBased series={toSeries(gas.rows, "entity_key")} source={src(gas)} /></Card>
    </div>
    <Callout title="Current dollars or adjusted dollars?">Current dollars are the prices people paid at the time. Adjusted, or chained, dollars remove inflation. Check the unit before you compare two years. For jobs and pay, see <Link className="link" href="/workforce">Workforce</Link>.</Callout>
    <section aria-labelledby="ex"><h2 id="ex" className="mb-3 text-lg font-semibold">Explore every economic measure</h2><Suspense fallback={<Loading />}><StatExplorer panels={["economic"]} exclude={WORK} defaultMetric="gdp-share" /></Suspense></section></div>;
}
