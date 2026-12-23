import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, SourceList } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "All 16 Sectors", description: "The directory of U.S. critical infrastructure sectors, and how each one connects to transportation." };
export default async function Page() {
  const d = await api<{ sectors: any[]; note: string; sources: any[] }>("/cross-sector");
  return (
    <div className="space-y-5">
      <PageHeader title="All 16 Sectors" crumbs={crumbsFor("/sectors")} badges={<Badge>{d.sectors.length} sectors</Badge>} description="The United States names sixteen critical infrastructure sectors. This Atlas covers one of them in full. The others are listed with their documented links to transportation." />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {d.sectors.map((s) => <li key={s.slug}><Link href={`/sectors/${s.slug}`} className={`group flex h-full flex-col rounded-lg border bg-surface p-4 hover:border-accent ${s.is_primary ? "border-accent" : "border-line"}`}>
          <span className="text-xs text-muted">Sector {String(s.number).padStart(2, "0")}</span><span className="font-semibold group-hover:text-accent">{s.name}</span><span className="mt-1 text-sm text-muted">{s.is_primary ? "You are here. Open the full Atlas for this sector." : s.flows[0]?.exchanged ?? "No link documented yet."}</span>
          <span className="mt-auto flex flex-wrap gap-1.5 pt-3">{s.is_primary ? <Badge tone="positive">Open</Badge> : <><Badge>No module here</Badge><Badge tone="accent">{s.flows.length} documented {s.flows.length === 1 ? "link" : "links"}</Badge></>}</span></Link></li>)}
      </ul>
      <Callout title="What “no module here” means">This application holds only transportation content. It never fills a gap with another sector’s data.</Callout>
      <SourceList sources={d.sources} />
    </div>
  );
}
