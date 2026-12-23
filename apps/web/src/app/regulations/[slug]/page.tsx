import { Callout, Card, DefinitionList } from "@atlas/ui";
import { ContentDetailPage, ExternalLinkRow, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("regulatory_documents", (await params).slug); }
const STATUS: Record<string, string> = { Binding: "This has legal force for those it covers.", "Proposed, not in force": "This is only a proposal. It does not create a duty today.", Guidance: "This is advice. It does not have the force of law on its own.", Superseded: "A later document replaced this one. It is kept for history." };
export default async function Page({ params }: P) {
  const { slug } = await params;
  return <ContentDetailPage table="regulatory_documents" slug={slug} moduleHref="/regulations" order={["who_should_check", "note"]}
    notice={<Callout tone="caution" title="Not legal advice">A teaching summary. Rules change and depend on your situation. Read the official text and ask a qualified person.</Callout>}
    before={(d) => (
      <Card className={/Superseded|not in force/i.test(d.legal_status ?? "") ? "!border-caution" : undefined}>
        <h2 className="text-base font-semibold">Legal status</h2>
        <p className="mt-1 max-w-[80ch] text-[0.95rem]"><strong>{d.legal_status ?? "Status not recorded"}.</strong> {STATUS[d.legal_status ?? ""]}</p>
        <p className="mt-2 text-xs text-muted">Status checked {d.last_verified ?? "— not yet verified"}. Confirm against the official source before relying on it.</p>
      </Card>
    )}
    after={(d) => d.versions?.length ? (
      <Card>
        <h2 className="mb-2 text-base font-semibold">Version history</h2>
        <ol className="space-y-2 border-l border-line pl-4 text-sm">{d.versions.map((v: any, i: number) => <li key={i}><p className="font-medium">{v.label}{v.date ? <span className="ml-2 font-normal text-muted">{v.date}</span> : null}</p>{v.change_summary && <p className="text-muted">{v.change_summary}</p>}</li>)}</ol>
      </Card>
    ) : null}
    aside={(d) => (
      <Card>
        <h2 className="mb-2 text-base font-semibold">Document record</h2>
        <DefinitionList items={[["Issuing authority", d.issuing_authority], ["Jurisdiction", d.jurisdiction], ["Type", String(d.doc_type ?? "").replace(/_/g, " ")], ["First published", d.publication_date], ["Latest revision", d.revision_date], ["Effective", d.effective_date],
          ["Official source", d.official_url ? <ExternalLinkRow href={d.official_url}>{new URL(d.official_url).hostname.replace("www.", "")}</ExternalLinkRow> : null]]} />
        <p className="mt-3 text-xs text-muted">Standards are summarized, not copied. Get the full text from the publisher.</p>
      </Card>
    )} />;
}
