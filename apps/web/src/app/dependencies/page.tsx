import Link from "next/link";
import type { Metadata } from "next";
import type { ContentListItem } from "@atlas/types";
import { Badge, Callout, Card, CardTitle, SourceList } from "@atlas/ui";
import { getDetail, getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { FlowTable, Interruption, SectorGraph } from "./Explorer";

export const metadata: Metadata = { title: "Dependencies", description: "How transportation and the other fifteen sectors rely on each other, with a source for every link." };
export default async function Page({ searchParams }: { searchParams: Promise<{ concept?: string }> }) {
  const slug = (await searchParams).concept ?? "";
  const [cs, concepts, concept] = await Promise.all([api<any>("/cross-sector"), getList("transport_concepts"), /^[a-z0-9-]{2,60}$/.test(slug) ? getDetail("transport_concepts", slug) : null]);
  const flows = cs.sectors.flatMap((s: any) => s.flows.map((f: any) => ({ ...f, other: s.slug, other_name: s.name, route: `/sectors/${s.slug}` })));
  const cats = Array.from(new Set(concepts.items.map((c) => c.category)));
  return (
    <div className="space-y-5">
      <PageHeader title="Dependencies" crumbs={crumbsFor("/dependencies")} badges={<><Badge>{cs.sectors.length - 1} other sectors</Badge><Badge>{flows.length} sourced links</Badge></>} description="What does transportation need, and who needs transportation? Every link shows its direction, how it works and what is still unknown." />
      {slug && <Card id="concept">{concept ? <><p className="text-sm text-muted">{concept.category}</p><h2 className="text-xl font-semibold">{concept.name}</h2><p className="mt-1">{concept.summary}</p><p className="mt-2 text-sm"><span className="font-medium">What it means. </span>{concept.details.what_it_means as string}</p><p className="mt-1 text-sm"><span className="font-medium">How it is counted. </span>{concept.details.how_it_is_counted as string}</p><div className="mt-3"><SourceList sources={concept.sources} /></div></> : <p>That concept is not in the published Atlas.</p>}</Card>}
      <Card><CardTitle sub="Arrows point from the supplier to the user. These are whole sectors, not companies or places." action={<Link className="link text-sm" href="/graph?path=sector-links">Open in the full graph</Link>}>Who relies on whom</CardTitle><SectorGraph flows={flows} /></Card>
      <Card><CardTitle sub="Sort by any column. “Both ways” appears only when each direction has its own source.">Every link</CardTitle><FlowTable flows={flows} /></Card>
      <Interruption />
      <section aria-labelledby="ideas"><h2 id="ideas" className="mb-2 text-lg font-semibold">The ideas behind the links</h2><p className="mb-3 max-w-[80ch] text-sm text-muted">An order is not a shipment, and an invoice is not a receipt. Select an idea to see what it means and how it is counted.</p>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{cats.map((c) => <Card key={c} as="div"><h3 className="font-semibold">{c}</h3><ul className="mt-1 space-y-1 text-sm">{concepts.items.filter((i: ContentListItem) => i.category === c).map((i) => <li key={i.slug}><Link className="link" href={i.route} aria-current={i.slug === slug ? "true" : undefined}>{i.name}</Link></li>)}</ul></Card>)}</div></section>
      <Callout title="What this page does not show">It names no critical route, hub or provider, and it does not rank weak points. A link means that a source describes a reliance. It does not say how large it is.</Callout>
      <SourceList sources={cs.sources} />
    </div>
  );
}
