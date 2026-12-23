import { Card, CardTitle } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("materials", (await params).slug); }
export default async function Page({ params }: P) {
  const { slug } = await params;
  return <ContentDetailPage table="materials" slug={slug} moduleHref="/commodities" order={["how_it_moves", "counting_tip"]} after={(d) => { const st = (d.statistics ?? []) as any[]; return st.length ? <div className="grid gap-5 lg:grid-cols-2">{[["freight-tons", "Weight moved"], ["freight-value", "Value moved"]].map(([m, t]) => { const rows = st.filter((x) => x.metric === m).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)); return rows.length ? <Card key={m}><CardTitle sub={`United States, ${rows[0].period}. Modeled estimates from the Freight Analysis Framework.`}>{t}</CardTitle><BarChart title={`${t}: ${d.name}, ${rows[0].period}`} unit={rows[0].unit} horizontal labels height={Math.max(150, rows.length * 34 + 50)} categories={rows.map((x) => x.entity_label)} series={[{ name: t, slot: 0, data: rows.map((x) => x.value) }]} source={`FHWA and BTS, Freight Analysis Framework ${rows[0].version}`} /></Card> : null; })}</div> : null; }} />;
}
