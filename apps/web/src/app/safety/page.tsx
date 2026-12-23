import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Safety Management", description: "How organizations learn from near misses, manage fatigue and keep safety from being overruled." };
export default function Page() { return <Library href="/safety" table="safety_controls" title="Safety Management" noun="topics" description="Safe trips depend on habits as much as equipment. These topics cover how people report, learn and decide."
  notice={<Callout tone="caution" title="For learning only">This is not an operating procedure. Follow your employer’s rules and the current regulations.</Callout>} />; }
