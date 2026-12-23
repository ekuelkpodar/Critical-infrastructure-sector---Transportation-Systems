import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, formatPeriod, formatValue, unitLabel } from "@atlas/ui";
import { getDetail, getList } from "@/components/content";
import { ModeIllustration } from "@/components/illustrations";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Seven Modes", description: "Aviation, highway, maritime, transit and passenger rail, pipeline, freight rail, and postal and shipping, compared fairly." };
export default async function Page() {
  const list = await getList("transport_modes");
  const modes = (await Promise.all(list.items.map((m) => getDetail("transport_modes", m.slug)))).filter((m): m is NonNullable<typeof m> => !!m);
  return (
    <div className="space-y-5">
      <PageHeader title="Seven Modes" crumbs={crumbsFor("/modes")} badges={<Badge>{modes.length} profiles</Badge>} description="Each mode is good at different things, and each is counted in its own way. Start with the question that interests you." />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modes.map((m) => <li key={m.slug}><Link href={m.route} className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface hover:border-accent"><ModeIllustration slug={m.slug} className="block w-full" /><span className="flex flex-1 flex-col p-4"><span className="text-lg font-semibold group-hover:text-accent">{m.name}</span><span className="mt-1 text-sm">{m.details.visitor_question as string}</span><span className="mt-auto pt-3"><Badge>{m.category}</Badge></span></span></Link></li>)}
      </ul>
      <section aria-labelledby="cmp">
        <h2 id="cmp" className="mb-2 text-lg font-semibold">What each mode counts</h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-surface"><table className="w-full text-sm"><caption className="sr-only">Modes compared by who uses them and how they are counted</caption><thead className="bg-surface-2 text-left text-xs text-muted"><tr>{["Mode", "Moves", "Who uses it", "One national measure", "Period"].map((h) => <th key={h} scope="col" className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>{modes.map((m) => { const o = m.indicator; return <tr key={m.slug} className="border-t border-line align-top"><th scope="row" className="px-3 py-2 text-left"><Link className="link" href={m.route}>{m.name}</Link></th><td className="px-3 py-2">{m.category}</td><td className="px-3 py-2">{((m.details.service_users as string[]) ?? []).slice(0, 3).join(", ")}</td><td className="px-3 py-2">{o ? <><span className="num font-medium">{formatValue(o.value, o.unit)}</span> {unitLabel(o.unit)}<span className="block text-xs text-muted">{o.metric.name}</span></> : <span className="text-caution">Not available. {String(m.details.indicator_gap ?? "")}</span>}</td><td className="px-3 py-2">{o ? formatPeriod(o.period, o.period_type) : "—"}</td></tr>; })}</tbody></table></div>
        <div className="mt-3"><Callout tone="caution" title="Do not rank these numbers">The measures use different units, periods and definitions. A larger number in one row does not mean a mode is larger, better or more important than another. To compare freight modes in one unit, use <Link className="link" href="/freight">the national charts in Follow a Load</Link>.</Callout></div>
      </section>
    </div>
  );
}
