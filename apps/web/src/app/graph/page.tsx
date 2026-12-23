import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { GraphExplorer } from "./GraphExplorer";

export const metadata: Metadata = { title: "Knowledge Graph", description: "See how modes, words, rules, controls and courses connect, with a source for each link." };

export default function Page() {
  return (
    <div>
      <PageHeader title="Knowledge Graph" crumbs={crumbsFor("/graph")} badges={<Badge>Published records only</Badge>}
        description="How do the ideas connect? Follow one load, one journey or one bad day for records. Nothing here is a real company, route or site." />
      <Suspense fallback={<Loading label="Loading graph" />}><GraphExplorer /></Suspense>
    </div>
  );
}
