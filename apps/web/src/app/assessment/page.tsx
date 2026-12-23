import type { Metadata } from "next";
import { Badge } from "@atlas/ui";
import { PageHeader } from "@/components/PageHeader";
import { Assessment } from "./Assessment";

export const metadata: Metadata = { title: "Readiness Self-Check", description: "Check your organization's records, access and recovery habits in private.", robots: { index: false, follow: false } };
export default function Page() {
  return <div><PageHeader title="Readiness Self-Check" crumbs={[{ href: "/", label: "Home" }, { href: "/defense", label: "Defense" }, { label: "Self-check" }]} actions={false} badges={<><Badge tone="caution">Private to you</Badge><Badge>Not a certification</Badge></>}
    description="Could you keep working if your records went down tomorrow? Answer what you can and get a plan. Nothing is published, ranked or shared." /><Assessment /></div>;
}
