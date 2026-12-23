import Link from "next/link";
import type { Metadata } from "next";
import type { ContentListItem } from "@atlas/types";
import { Badge, Callout, Card } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Historical Cases", description: "What official records say happened, what is still unknown, and what anyone can learn." };
export default function Page() {
  return <Library href="/cases" table="incidents" title="Historical Cases" noun="cases" metaKeys={[{ key: "date" }]} description="What went wrong, and what did people change afterward? Each case keeps the documented facts apart from what is not known."
    notice={<Callout title="From the record only">Cases rely on official reports and primary sources. They do not guess at causes and do not explain how to repeat an event.</Callout>}
    before={(items: ContentListItem[]) => <Card><h2 className="text-base font-semibold">Timeline</h2><ol className="mt-3 border-l-2 border-line pl-4">{[...items].sort((a, b) => String((a as any).date).localeCompare(String((b as any).date))).map((i) => <li key={i.slug} className="relative pb-3 last:pb-0"><span aria-hidden className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent" /><span className="num mr-2 text-sm text-muted">{String((i as any).date ?? "").slice(0, 4)}</span><Link href={i.route} className="link text-sm font-medium">{i.name}</Link> <Badge>{(i as any).incident_category}</Badge></li>)}</ol></Card>} />;
}
