import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Observation } from "@atlas/types";
import { Badge, Card, CardTitle, SourceList, StatCard } from "@atlas/ui";
import { LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { apiOrNull } from "@/lib/api";
import { sourceLine } from "@/lib/series";

type P = { params: Promise<{ code: string }> };
type Stat = { metric: string; dataset: string; latest: Observation; series: { period: string; value: number | null }[] };
const get = (code: string) => (/^[0-9-]{2,7}$/.test(code) ? apiOrNull<any>(`/industries/${code}`) : Promise.resolve(null));
export async function generateMetadata({ params }: P): Promise<Metadata> { const d = await get((await params).code).catch(() => null); return d ? { title: `NAICS ${d.code} ${d.title}`, description: d.description } : { title: "Not found" }; }

export default async function Industry({ params }: P) {
  const d = await get((await params).code);
  if (!d) notFound();
  const stats: Stat[] = d.statistics, head = stats.filter((s) => ["establishments", "employment", "average-annual-pay", "average-weekly-wage"].includes(s.metric)), trends = stats.filter((s) => ["employment-monthly", "employment", "average-annual-pay"].includes(s.metric) && s.series.length > 2);
  return (
    <div className="space-y-5">
      <PageHeader title={`${d.code} ${d.title}`} description={d.description} crumbs={[...crumbsFor("/industries").slice(0, 2), { href: "/industries", label: "Industry Codes" }, ...d.ancestors.map((a: any) => ({ href: `/industries/${a.code}`, label: a.code })), { label: d.code }]} badges={<Badge>{d.classification_system.replace("NAICS", "NAICS ")}</Badge>} />
      {head.length ? <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{head.map((s) => <StatCard key={s.metric + s.dataset} kpi={{ id: s.metric, label: s.latest.metric.name, group: "", note: null, observation: s.latest }} />)}</section> : <Card><p className="text-sm">No figures are loaded for this code. That means missing data, not zero.</p></Card>}
      <div className="grid gap-5 xl:grid-cols-2">{trends.map((s) => <Card key={s.metric + s.dataset}><CardTitle sub={`${s.latest.unit}. United States.`}>{s.latest.metric.name}</CardTitle><LineChart title={`${s.latest.metric.name}, NAICS ${d.code}`} unit={s.latest.unit} zeroBased series={[{ name: s.latest.metric.name, data: s.series.map((p) => [p.period, p.value]) }]} source={sourceLine(s.latest)} /></Card>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><h2 className="mb-2 text-base font-semibold">Examples</h2>{d.examples?.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{d.examples.map((e: string) => <li key={e}>{e}</li>)}</ul> : <p className="text-sm text-muted">No examples recorded.</p>}</Card>
        <Card><h2 className="mb-2 text-base font-semibold">{d.children.length ? "Inside this code" : "Where it sits"}</h2>{d.children.length ? <ul className="space-y-1.5 text-sm">{d.children.map((c: any) => <li key={c.code}><Link className="link" href={`/industries/${c.code}`}>{c.code} {c.title}</Link></li>)}</ul> : <p className="text-sm">{d.ancestors.length ? <>Part of <Link className="link" href={`/industries/${d.ancestors.at(-1).code}`}>{d.ancestors.at(-1).code} {d.ancestors.at(-1).title}</Link>.</> : "This is the top level."}</p>}</Card>
      </div>
      <Card><SourceList sources={d.sources} /></Card>
    </div>
  );
}
