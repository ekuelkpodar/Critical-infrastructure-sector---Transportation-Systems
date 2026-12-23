import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle, SyntheticBadge } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { emissionIntensity } from "@/lib/accounting";
import { getObs, sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Environment", description: "Where transportation's greenhouse gases come from, and how emissions per ton-mile are worked out." };
export default async function Page() {
  const [share, src] = await Promise.all([getObs("metric=ghg-share&region=US&limit=200"), getObs("metric=ghg-source-share&region=US&limit=200")]);
  const rows = src.rows.filter((r) => r.value !== null).sort((a, b) => b.value! - a.value!), s = share.rows.at(-1), x = emissionIntensity("240", "1200");
  return <div className="space-y-5"><PageHeader title="Environment" crumbs={crumbsFor("/environment")} badges={<Badge>EPA national inventory</Badge>} description="Which vehicles produce the most greenhouse gas? See the national split, then learn how to compare two trips fairly." />
    <div className="grid gap-5 xl:grid-cols-2">
      <Card><CardTitle sub={`Percent of transportation greenhouse gas emissions, ${rows[0]?.period}. United States.`}>Where transportation emissions come from</CardTitle><BarChart title={`Transportation greenhouse gas emissions by source, ${rows[0]?.period}`} unit="percent" horizontal labels height={280} categories={rows.map((r) => r.entity_label ?? r.entity_key)} series={[{ name: "Share", slot: 0, data: rows.map((r) => r.value) }]} source={sourceLine(Object.values(src.provenance)[0])} />{s && <p className="mt-2 text-sm">Transportation produced <strong className="num">{s.value}%</strong> of all U.S. greenhouse gas emissions in {s.period}. Shares are rounded by the source, so they may not add to exactly 100.</p>}</Card>
      <Card><CardTitle sub="A made-up trip">Emissions per ton-mile <SyntheticBadge label="Not a real factor" /></CardTitle>
        <p className="text-sm">A fictional trip releases 240 kg of CO₂ equivalent while doing 1,200 short ton-miles of work.</p>
        <p className="num mt-3 rounded-lg bg-surface-2 p-4 text-center text-xl font-semibold">240 kg ÷ 1,200 short ton-miles = {x?.toNumber()} kg per short ton-mile</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm"><li>This number teaches the method. Do not use it for a real trip.</li><li>Total emissions and emissions per ton-mile answer different questions. A long, full train can have a high total and a low rate.</li><li>Say what is counted: only the vehicle, or also making the fuel?</li><li>Say which ton: short, long or metric.</li></ul></Card>
    </div>
    <Callout title="Fair comparisons need the same edges">Compare modes only for the same goods, the same start and end, and the same things counted. Include the truck trips at both ends of a train trip.</Callout>
    <p className="text-sm"><Link className="link" href="/academy/environmental-accounting">Take the environmental accounting course</Link> or read about <Link className="link" href="/technology/electric-vehicles">electric vehicles</Link>.</p></div>;
}
