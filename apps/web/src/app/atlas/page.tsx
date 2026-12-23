import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { AtlasExplorer } from "./AtlasExplorer";

export const metadata: Metadata = { title: "State Atlas", description: "Map and compare freight, transit, jobs and pay by state." };
export default function Page() {
  return <div><PageHeader title="State Atlas" crumbs={crumbsFor("/atlas")} badges={<><Badge>States only</Badge><Badge>Public totals</Badge></>} description="How does your state compare? See freight, transit and transportation jobs on a map, then put two places side by side." /><Suspense fallback={<Loading label="Loading the map" />}><AtlasExplorer /></Suspense></div>;
}
