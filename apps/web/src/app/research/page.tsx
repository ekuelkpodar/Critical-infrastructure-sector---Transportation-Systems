import type { Metadata } from "next";
import { Badge, Callout, Card, SourceList } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { ResearchList } from "./ResearchList";

export const metadata: Metadata = { title: "Research Index", description: "Published studies on freight, transit, safety and logistics, listed from an open index." };
export default async function Page() {
  const d = await api<any>("/research");
  return (
    <div className="space-y-5">
      <PageHeader title="Research Index" crumbs={crumbsFor("/research")} badges={<><Badge>{d.count} publications</Badge>{d.retrieved_at && <Badge tone="accent">Retrieved {d.retrieved_at}</Badge>}</>}
        description="Where do researchers look? Browse published studies and open the original." />
      <Callout title="How this list is built">{d.note} Citation counts reflect the index on the retrieval date. The Atlas does not summarize these papers, and a few may be only loosely related.</Callout>
      {d.count === 0 ? <Card><p className="text-sm text-muted">No publications are loaded. Run <code>atlas ingest openalex</code> to retrieve them.</p></Card> : <ResearchList items={d.items} themes={d.themes} />}
      <Card><SourceList sources={d.sources} /></Card>
    </div>
  );
}
