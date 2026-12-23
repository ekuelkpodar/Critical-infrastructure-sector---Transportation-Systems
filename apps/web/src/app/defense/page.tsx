import Link from "next/link";
import type { Metadata } from "next";
import type { ContentListItem } from "@atlas/types";
import { Badge, Callout, Card, buttonClass } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Defense Practices", description: "Practical controls for shipping, transit and payment records, arranged by the six functions of NIST CSF 2.0." };
const FUNCTIONS: [string, string][] = [["Govern", "Decide who is responsible"], ["Identify", "Know what you have"], ["Protect", "Keep it safe"], ["Detect", "Notice trouble"], ["Respond", "Act on it"], ["Recover", "Get back to work"]];
const PATHS: { who: string; why: string; steps: [string, string][] }[] = [
  { who: "Small carrier", why: "Few people, many documents and changing payment details.", steps: [["/threats/freight-identity-fraud", "Freight identity fraud"], ["/academy/dispatch-economics-course", "Dispatch economics"], ["/continuity/dispatch-continuity", "Keep dispatch going"], ["/assessment", "Private self-check"]] },
  { who: "Public transit administrator", why: "Riders need correct information, even in an outage.", steps: [["/continuity/passenger-information-outage", "When rider information fails"], ["/continuity/fare-suspension", "When fares cannot be collected"], ["/academy/accessible-transport", "Accessible transport"], ["/assessment", "Private self-check"]] },
  { who: "Logistics software provider", why: "Many customers depend on one service and its records.", steps: [["/academy/vendor-assurance", "Vendor assurance"], ["/academy/data-quality", "Data quality"], ["/continuity/records-recovery", "Bring records back"], ["/assessment", "Private self-check"]] },
];
export default async function Page({ searchParams }: { searchParams: Promise<{ function?: string }> }) {
  const f = (await searchParams).function, valid = FUNCTIONS.some(([x]) => x === f);
  return <Library key={f ?? "all"} href="/defense" table="security_controls" title="Defense Practices" noun="controls" badges={<Badge>NIST CSF 2.0</Badge>} facets={[{ key: "csf_function", label: "Function", values: FUNCTIONS.map(([x]) => ({ value: x, label: x })) }]} initial={valid ? { csf_function: f! } : {}} description="Protect the records that tell people what moved, who signed and who gets paid. Each control says who does it, what proves it and when to check again."
    notice={<Callout title="Guidance, not a certificate">These are teaching summaries. Using them does not prove that you follow any law or standard.</Callout>}
    before={(items: ContentListItem[]) => <>
      <Card><h2 className="text-base font-semibold">Six functions</h2><ol className="mt-3 grid gap-2 sm:grid-cols-3 xl:grid-cols-6">{FUNCTIONS.map(([x, what]) => <li key={x}><Link href={`/defense?function=${x}`} aria-current={x === f ? "true" : undefined} className={`flex h-full flex-col rounded-lg border p-3 hover:border-accent ${x === f ? "border-accent bg-accent-soft" : "border-line"}`}><span className="text-sm font-semibold">{x}</span><span className="text-xs text-muted">{what}</span><span className="num mt-auto pt-2 text-xl font-semibold">{items.filter((i) => (i as any).csf_function === x).length}<span className="ml-1 text-xs font-normal text-muted">controls</span></span></Link></li>)}</ol></Card>
      <section aria-labelledby="paths"><h2 id="paths" className="mb-2 text-lg font-semibold">Start from your own work</h2><div className="grid gap-3 lg:grid-cols-3">{PATHS.map((p) => <Card key={p.who} as="div"><h3 className="font-semibold">{p.who}</h3><p className="text-sm text-muted">{p.why}</p><ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{p.steps.map(([h, l]) => <li key={h}><Link className="link" href={h}>{l}</Link></li>)}</ol></Card>)}</div>
        <div className="mt-3 flex flex-wrap gap-2"><Link className={buttonClass("primary")} href="/continuity/tabletop">Practice a records outage</Link><Link className={buttonClass()} href="/assessment">Start the private self-check</Link></div></section></>} />;
}
