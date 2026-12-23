import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading, SyntheticBadge, buttonClass, formatValue } from "@atlas/ui";
import { BarChart, LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { getObs, sourceLine, toSeries } from "@/lib/series";
import { PassengerJourney } from "./PassengerJourney";

export const metadata: Metadata = { title: "Passenger Journey", description: "See why eight boardings can be four people, and read transit and airline counts separately." };

export default async function Page() {
  const [monthly, air, annual, pm] = await Promise.all([getObs("metric=transit-boardings-monthly&region=US&limit=5000"), getObs("metric=airline-enplanements&region=US&limit=5000"), getObs("metric=transit-boardings&region=US&limit=500"), getObs("metric=transit-passenger-miles&region=US&limit=500")]);
  const latest = annual.rows.filter((r) => r.entity_key === "ntd:total").map((r) => r.period).sort().at(-1)!;
  const total = annual.rows.find((r) => r.entity_key === "ntd:total" && r.period === latest), miles = pm.rows.find((r) => r.entity_key === "ntd:total" && r.period === latest);
  const byType = annual.rows.filter((r) => r.period === latest && r.entity_key !== "ntd:total" && r.value !== null).sort((x, y) => y.value! - x.value!).slice(0, 8);
  const avg = total?.value && miles?.value ? miles.value / total.value : null;
  const demo = [1, 2, 3, 4, 30], mean = demo.reduce((x, y) => x + y, 0) / demo.length;
  return (
    <div className="space-y-5">
      <PageHeader title="Passenger Journey" crumbs={crumbsFor("/passengers")} badges={<><SyntheticBadge label="Fictional journey" /><Badge>No trip histories</Badge></>}
        description="Do eight boardings mean eight people? Move four travelers across town and see how the same trip gives four different counts." />
      <Suspense fallback={<Loading label="Loading the journey" />}><PassengerJourney /></Suspense>
      <section aria-labelledby="nat" className="space-y-3">
        <h2 id="nat" className="text-lg font-semibold">National counts, kept apart</h2>
        <p className="max-w-[80ch] text-sm text-muted">Transit boardings and airline enplanements both count people getting on. They come from different programs and mean different trips, so they get separate charts and are never added.</p>
        <div className="grid gap-5 xl:grid-cols-2">
          <Card><CardTitle sub="Unlinked passenger trips per month. United States.">Transit boardings</CardTitle><LineChart title="Monthly transit boardings, United States" unit="unlinked passenger trips" zeroBased series={toSeries(monthly.rows, "entity_key", undefined, ["ntdgroup:total", "ntdgroup:bus", "ntdgroup:rail"])} source={sourceLine(Object.values(monthly.provenance)[0])} /></Card>
          <Card><CardTitle sub="Passengers boarding U.S. airline flights per month.">Airline enplanements</CardTitle><LineChart title="Monthly airline enplanements" unit="passengers" zeroBased series={toSeries(air.rows, "entity_key", undefined, ["service:airline-total", "service:airline-domestic", "service:airline-international"])} source={sourceLine(Object.values(air.provenance)[0])} /></Card>
          <Card><CardTitle sub={`Largest eight service types, report year ${latest}. United States.`}>Which services carry the boardings</CardTitle><BarChart title={`Transit boardings by service type, ${latest}`} unit="unlinked passenger trips" horizontal labels categories={byType.map((r) => r.entity_label ?? r.entity_key)} series={[{ name: "Boardings", slot: 0, data: byType.map((r) => r.value) }]} source={sourceLine(Object.values(annual.provenance)[0])} /></Card>
          <Card>
            <CardTitle sub="One big number can pull an average">Average or middle value?</CardTitle>
            <p className="text-sm">Five made-up trips of {demo.join(", ")} miles have an average of <strong className="num">{mean} miles</strong>. The middle trip, the median, is <strong className="num">{demo[2]} miles</strong>. The one long trip pulled the average up.</p>
            {avg !== null && <p className="mt-3 text-sm">In report year {latest}, national transit passenger-miles divided by boardings give an average of <strong className="num">{avg.toFixed(1)} miles per boarding</strong> ({formatValue(miles!.value)} ÷ {formatValue(total!.value)}). The published totals cannot give a median. This is per boarding, not per journey.</p>}
            <p className="mt-3 text-sm">Pay works the same way: see <Link className="link" href="/workforce">average and median pay</Link>.</p>
          </Card>
        </div>
        <Callout title="Which year is it?">A calendar year runs January to December. The federal fiscal year 2025 ran from October 2024 to September 2025. A transit report year follows each agency’s own fiscal year, so agencies in one report year may cover different months. Check the period before you compare.</Callout>
      </section>
      <div className="flex flex-wrap gap-2"><Link className={buttonClass("primary")} href="/lab?model=passenger-counting">Try the passenger lab</Link><Link className={buttonClass()} href="/modes/mass-transit-passenger-rail">Mass transit and passenger rail</Link><Link className={buttonClass()} href="/modes/aviation">Aviation</Link></div>
    </div>
  );
}
