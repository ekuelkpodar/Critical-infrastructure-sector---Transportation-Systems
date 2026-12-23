import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, SyntheticBadge } from "@atlas/ui";
import { PageHeader } from "@/components/PageHeader";
import { Tabletop } from "./Tabletop";

export const metadata: Metadata = { title: "Tabletop: The Records Are Down", description: "A practice exercise about a delivery receipt that does not match the invoice during a records outage." };
export default function Page() {
  return <div><PageHeader title="Tabletop: The Records Are Down" crumbs={[{ href: "/", label: "Home" }, { href: "/continuity", label: "Continuity" }, { label: "Tabletop" }]} badges={<SyntheticBadge label="Fictional exercise" />} description="The goods arrived. The receipt and the invoice disagree, and the records system is out. What do you do first?" /><Suspense fallback={<Loading />}><Tabletop /></Suspense></div>;
}
