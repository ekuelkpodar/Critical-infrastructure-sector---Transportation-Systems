import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Technology", description: "The systems that plan trips, count riders and exchange shipping records, in plain words." };
export default function Page() { return <Library href="/technology" table="technologies" title="Technology" noun="technologies" facets={[{ key: "category", label: "Kind" }]} description="What does each system do, and what happens when it is wrong? From dispatch software to passenger counters."
  notice={<Callout title="What this library leaves out">Entries describe general types. There are no layouts, settings, addresses or weaknesses of any real system.</Callout>} />; }
