import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Organizations", description: "The agencies and international bodies that set rules, publish data and investigate accidents." };
export default function Page() { return <Library href="/organizations" table="organizations" title="Organizations" noun="organizations" facets={[{ key: "org_type", label: "Kind" }]} description="Who makes the rules, who counts and who investigates? Find the right agency and its official site." notice={<Callout title="Public bodies only">The Atlas does not list, rate or rank private carriers, brokers or operators.</Callout>} />; }
