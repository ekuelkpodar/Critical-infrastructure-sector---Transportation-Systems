import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, SyntheticBadge, buttonClass } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { Workbench } from "./Workbench";

export const metadata: Metadata = { title: "Dispatch Workbench", description: "Compare fictional truckloads and see how empty miles change what a load leaves behind." };
export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="Dispatch Workbench" crumbs={crumbsFor("/dispatch")} badges={<><SyntheticBadge label="Fictional loads" /><Badge>Runs in your browser</Badge></>}
        description="Why can a lower-paying load leave more money? Compare two made-up loads and look at the empty miles." />
      <Callout tone="caution" title="A practice tool, not a dispatch system">It cannot find, book or assign a load, and it does not check driver hours. Do not enter real rates, names, customers or locations.</Callout>
      <Workbench />
      <div className="flex flex-wrap gap-2"><Link className={buttonClass()} href="/lab?model=empty-mile-economics">Open the empty-mile lab</Link><Link className={buttonClass()} href="/academy">Take a dispatch course</Link><Link className={buttonClass()} href="/statistics?metric=diesel-price">See diesel prices</Link></div>
    </div>
  );
}
