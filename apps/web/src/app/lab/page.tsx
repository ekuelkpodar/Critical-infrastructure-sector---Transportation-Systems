import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, SyntheticBadge } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { Lab } from "./Lab";

export const metadata: Metadata = { title: "Four Labs", description: "Four small models: counting a shipment, empty miles, paperwork delays and passenger counts." };
export default function Page() {
  return <div><PageHeader title="Four Labs" crumbs={crumbsFor("/lab")} badges={<SyntheticBadge label="All inputs and results are made up" />} description="What happens if you change one thing? Each lab starts from a plain example, shows its assumptions and checks its own math." /><Suspense fallback={<Loading label="Loading the labs" />}><Lab /></Suspense></div>;
}
