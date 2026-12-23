import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { Library } from "@/components/Library";
import { getObs, sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Commodity Groups", description: "Ten groups of goods, how each one moves, and how much the nation moved." };
export default async function Page() {
  const r = await getObs("metric=freight-tons&region=US&limit=1000"), top = r.rows.filter((x) => x.period === "2024" && x.entity_key?.startsWith("sctg:") && x.value !== null).sort((a, b) => b.value! - a.value!).slice(0, 12);
  return <Library href="/commodities" table="materials" title="Commodity Groups" noun="groups" badges={<Badge>43 federal commodity codes</Badge>} description="Gravel is heavy and travels a short way. Phones are light and valuable. What is being moved shapes how it moves."
    before={() => <Card><CardTitle sub="The twelve heaviest of 43 commodity codes, by weight. United States, 2024.">What weighs the most?</CardTitle><BarChart title="Freight tons by commodity, United States, 2024" unit="thousand short tons" horizontal labels height={380} categories={top.map((x) => x.entity_label ?? x.entity_key)} series={[{ name: "Tons", slot: 0, data: top.map((x) => x.value) }]} source={sourceLine(Object.values(r.provenance)[0])} /></Card>}
    after={<Callout title="Weight is not importance">A light shipment of medicine can matter more than a heavy load of stone. These figures describe weight only.</Callout>} />;
}
