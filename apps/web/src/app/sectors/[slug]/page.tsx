import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Badge, Card, DefinitionList, EmptyState, SourceList, buttonClass } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { apiOrNull } from "@/lib/api";

type P = { params: Promise<{ slug: string }> };
const load = (slug: string) => (/^[a-z-]{3,60}$/.test(slug) ? apiOrNull<any>(`/sectors/${slug}`) : Promise.resolve(null));
export async function generateMetadata({ params }: P): Promise<Metadata> { const s = await load((await params).slug); return { title: s ? s.name : "Not found" }; }
export default async function Page({ params }: P) {
  const s = await load((await params).slug);
  if (!s) notFound();
  return (
    <div className="space-y-5">
      <PageHeader title={s.name} crumbs={crumbsFor("/sectors", s.name)} badges={<><Badge>Sector {s.number} of 16</Badge>{!s.module_available && <Badge tone="caution">No module here</Badge>}</>} description={`Sector Risk Management Agency: ${s.srma}.`} />
      {!s.module_available && <EmptyState title={`This application does not cover ${s.name}`} action={<Link className={buttonClass("primary")} href="/">Go to Transportation Systems</Link>}>Only its documented links to transportation are shown. No data from another sector is loaded in its place.</EmptyState>}
      <section aria-labelledby="links"><h2 id="links" className="mb-2 text-lg font-semibold">Links to transportation</h2>
        {s.flows.length === 0 ? <p className="text-sm text-muted">No link has been documented yet.</p> : <div className="grid gap-4 lg:grid-cols-2">{s.flows.map((f: any, i: number) => (
          <Card key={i}><h3 className="font-semibold">{f.from_label} → {f.to_label}</h3><p className="mt-1 text-sm">{f.exchanged}. {f.description}</p>
            <div className="mt-3"><DefinitionList items={[["How it works", f.mechanism], ["Kind of link", f.nature], ["Goes both ways", f.reciprocal ? "Yes, with evidence for each direction" : "Not documented"], ["What we do not know", f.uncertainty], ["Other options", f.alternative], ["How soon it shows", f.lag]]} /></div><div className="mt-3"><SourceList sources={f.sources} /></div></Card>))}</div>}
      </section>
      <Link className="link text-sm" href="/dependencies">See every dependency together</Link>
    </div>
  );
}
