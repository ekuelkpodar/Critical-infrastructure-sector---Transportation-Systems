import Link from "next/link";
import { notFound } from "next/navigation";
import { Callout, Card, CardTitle, NotAvailableCard, SourceList, StatCard, humanize } from "@atlas/ui";
import { RecordMeta, RelatedPanel, detailMetadata, getDetail, getList } from "@/components/content";
import { ModeIllustration } from "@/components/illustrations";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("transport_modes", (await params).slug); }
const LISTS = ["service_users", "operator_roles", "occupations", "ownership_models", "revenue_categories", "cost_categories", "oversight", "technology", "accessibility", "dependencies", "continuity_practices"];
const TITLES: Record<string, string> = { service_users: "Who uses it", operator_roles: "Who runs it", occupations: "Jobs", ownership_models: "Who owns it", revenue_categories: "Where the money comes from", cost_categories: "What it costs to run", oversight: "Who oversees it", technology: "Technology", accessibility: "Access for everyone", dependencies: "What it depends on", continuity_practices: "Keeping service going" };

export default async function Page({ params }: P) {
  const { slug } = await params;
  const d = await getDetail("transport_modes", slug);
  if (!d) notFound();
  const x = d.details as Record<string, any>, all = (await getList("transport_modes")).items, i = all.findIndex((m) => m.slug === slug), next = all[(i + 1) % all.length];
  const kinds = new Map<string, any[]>();
  for (const a of d.archetypes ?? []) kinds.set(a.kind, [...(kinds.get(a.kind) ?? []), a]);
  return (
    <article className="space-y-5">
      <PageHeader title={d.name} description={d.summary} crumbs={crumbsFor("/modes", d.name)} badges={<RecordMeta d={d} />} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="!p-0 overflow-hidden"><ModeIllustration slug={slug} className="block w-full" /></Card>
        <Card><p className="text-sm font-medium text-accent">A visitor asks</p><h2 className="mt-1 text-xl font-semibold">{x.visitor_question}</h2><p className="mt-2 text-[1.02rem]">{x.answer}</p></Card>
      </div>
      <section aria-label="National measure" className="grid gap-4 md:grid-cols-2">
        {d.indicator ? <StatCard kpi={{ id: "i", label: d.indicator.metric.name, group: "", note: d.indicator.metric.limitations, observation: d.indicator }} /> : <NotAvailableCard label="National measure" reason={String(x.indicator_gap ?? "No checked figure is loaded for this mode.")} />}
        {x.terminology?.length > 0 && <Card><CardTitle>Words to know</CardTitle><dl className="space-y-1.5 text-sm">{(x.terminology as string[]).map((t) => { const [w, m] = t.split(" :: "); return <div key={t}><dt className="inline font-medium">{w}: </dt><dd className="inline text-muted">{m}</dd></div>; })}</dl></Card>}
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{LISTS.filter((k) => x[k] && (!Array.isArray(x[k]) || x[k].length)).map((k) => <Card key={k}><h2 className="mb-1.5 text-base font-semibold">{TITLES[k] ?? humanize(k)}</h2>{Array.isArray(x[k]) ? <ul className="list-disc space-y-0.5 pl-5 text-sm">{x[k].map((v: string) => <li key={v}>{v}</li>)}</ul> : <p className="text-sm">{x[k]}</p>}</Card>)}</div>
      {kinds.size > 0 && <Card><CardTitle sub="General types, not real vehicles or places">In the encyclopedia</CardTitle><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...kinds].map(([k, xs]) => <div key={k}><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{humanize(k)}</h3><ul className="mt-1 text-sm">{xs.map((a) => <li key={a.slug}><Link className="link" href={`/encyclopedia/${a.slug}`}>{a.name}</Link></li>)}</ul></div>)}</div></Card>}
      <Callout title="Keep learning">Take the <Link className="link" href={`/academy?q=${encodeURIComponent(d.name)}`}>short course</Link>, or continue to <Link className="link" href={next.route}>{next.name}</Link>.</Callout>
      <RelatedPanel related={d.related} graphKey={d.key} />
      <Card><SourceList sources={d.sources} /><p className="mt-3 text-xs text-muted">Educational summary written for the Atlas. Check the cited sources for detail.</p></Card>
    </article>
  );
}
