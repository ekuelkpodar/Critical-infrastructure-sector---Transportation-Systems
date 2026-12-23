import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle, SourceList } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { LinkCard } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Who Does What", description: "Carriers, brokers, terminals, agencies and riders: the groups that make transportation work." };
export default async function Page() {
  const d = await api<any>("/industries"), subs = d.industries.filter((i: any) => i.level === 3 && i.establishments != null).sort((a: any, b: any) => b.establishments - a.establishments);
  return (
    <div className="space-y-5">
      <PageHeader title="Who Does What" crumbs={crumbsFor("/ecosystem")} badges={<Badge>{d.ecosystem.length} groups</Badge>} description="A carrier moves the goods. A broker finds the carrier. A terminal hands them over. Meet the groups behind one delivery." />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{d.ecosystem.map((e: any) => <li key={e.slug}><LinkCard href={e.route} title={e.name} meta={e.crosswalk.slice(0, 3).map((c: any) => <Badge key={c.code} title={c.title}>NAICS {c.code}</Badge>)}>{e.summary}</LinkCard></li>)}</ul>
      <Card><CardTitle sub={`Business locations by subsector, ${d.establishments_period}. Private employers only.`} action={<Link className="link text-sm" href="/industries">All codes</Link>}>How the businesses divide up</CardTitle><BarChart horizontal labels title={`Transportation and warehousing locations, ${d.establishments_period}`} unit="establishments" height={360} categories={subs.map((s: any) => s.title)} series={[{ name: "Business locations", slot: 0, data: subs.map((s: any) => s.establishments) }]} source={sourceLine(d.establishments_provenance)} /></Card>
      <Callout title="One company can fill several roles">{d.note}</Callout>
      <SourceList sources={d.sources} />
    </div>
  );
}
