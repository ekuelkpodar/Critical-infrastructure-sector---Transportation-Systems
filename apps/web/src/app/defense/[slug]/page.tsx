import Link from "next/link";
import { Badge, Callout, Card, DefinitionList } from "@atlas/ui";
import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("security_controls", (await params).slug); }
export default async function Page({ params }: P) {
  return <ContentDetailPage table="security_controls" slug={(await params).slug} moduleHref="/defense" skip={["csf_function", "owner", "cadence", "standards", "threats_addressed"]} order={["objective", "evidence", "verification", "limitations"]}
    aside={(d) => { const x = d.details as any; return <Card><h2 className="mb-2 text-base font-semibold">At a glance</h2><DefinitionList items={[["Function", <Badge key="f">{x.csf_function}</Badge>], ["Who does it", x.owner], ["How often", x.cadence], ["Standards", (x.standards ?? []).join("; ")], ["Helps against", <span key="t">{(x.threats_addressed ?? []).map((t: string, i: number) => <span key={t}>{i > 0 && ", "}<Link className="link" href={`/threats/${t}`}>{t.replace(/-/g, " ")}</Link></span>)}</span>]]} /></Card>; }}
    after={() => <Callout title="Not a certificate">Completing this control does not prove compliance. Ask a qualified person about your duties.</Callout>} />;
}
