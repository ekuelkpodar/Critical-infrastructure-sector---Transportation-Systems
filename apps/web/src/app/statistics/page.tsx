import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";

export const metadata: Metadata = { title: "Trends", description: "Freight, passenger and infrastructure measures, each with its own unit, period and source." };
export default async function Page({ searchParams }: { searchParams: Promise<{ metric?: string }> }) {
  const economic = ["diesel-price", "gasoline-price"].includes((await searchParams).metric ?? "");
  return <div className="space-y-5"><PageHeader title="Trends" crumbs={crumbsFor("/statistics")} badges={<Badge>National series</Badge>} description="Pick one measure and see how it changes. Each chart shows one unit from one source, so nothing is mixed by accident." />
    <Callout title="Some numbers cannot share a chart">Tons, ton-miles, boardings and dollars answer different questions. When you change the measure, the chart starts again. To see why two measures cannot be compared, use the check on <a className="link" href="/sources#compare">Sources and Methods</a>.</Callout>
    <Suspense fallback={<Loading />}><StatExplorer panels={economic ? ["freight", "passenger", "infrastructure", "economic"] : ["freight", "passenger", "infrastructure"]} defaultMetric="freight-tons" /></Suspense></div>;
}
