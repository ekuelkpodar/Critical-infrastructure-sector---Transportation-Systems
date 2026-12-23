import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle, SourceList } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { IndustryScope } from "@/components/IndustryScope";
import { IndustryTable } from "@/components/tables";
import { api } from "@/lib/api";
import { sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Industry Codes", description: "The official industry codes for transportation and warehousing, with jobs and pay." };

export default async function Industries() {
  const d = await api<any>("/industries");
  const groups = d.industries.filter((i: any) => i.level === 3 && i.establishments != null);
  return (
    <div className="space-y-6">
      <PageHeader title="Industry Codes" crumbs={crumbsFor("/industries")} badges={<><Badge tone="accent">NAICS 2022, sector 48-49</Badge><Badge>{d.industries.length} categories</Badge></>}
        description="Statistics need to know who counts as transportation. These codes sort businesses by what they mainly do." />
      <Card>
        <CardTitle sub={`Business locations, ${d.establishments_period}. Select a bar to open the industry.`}>Subsectors compared</CardTitle>
        <BarChart title={`Establishments by transportation subsector, ${d.establishments_period}`} unit="establishments" horizontal labels categories={groups.map((g: any) => `${g.code} ${g.title}`)}
          series={[{ name: "Establishments", data: groups.map((g: any) => g.establishments) }]} links={groups.map((g: any) => `/industries/${g.code}`)} source={sourceLine(d.establishments_provenance)} />
      </Card>
      <IndustryScope groups={d.ecosystem} period={d.establishments_period} establishments={d.industries.find((i: any) => i.code === "48-49")?.establishments ?? null} />
      <Card>
        <CardTitle sub="A dash means no figure is loaded. It does not mean zero.">All codes</CardTitle>
        <IndustryTable rows={d.industries} period={d.establishments_period} />
      </Card>
      <Callout title="What these codes leave out">{d.note}</Callout>
      <Card><SourceList sources={d.sources} /></Card>
    </div>
  );
}
