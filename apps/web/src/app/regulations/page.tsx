import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Rules and Guidance", description: "Laws, rules, proposals and guidance for transportation, each labeled by its legal status." };
const STATUS = ["Binding", "Proposed, not in force", "Guidance", "Superseded"];
export default function Page() {
  return <Library href="/regulations" table="regulatory_documents" title="Rules and Guidance" noun="documents" metaKeys={[{ key: "legal_status", tone: "accent" }, { key: "issuing_authority" }]} facets={[{ key: "legal_status", label: "Status", values: STATUS.map((s) => ({ value: s, label: s })) }, { key: "category", label: "Area" }]}
    description="Is it a law, a proposal or advice? Every entry shows its status, who issued it and when we last checked."
    notice={<Callout tone="caution" title="Not legal advice">A proposal is not a rule. Guidance is not a law. Nothing here decides whether anyone complies or may drive, sail, fly or dispatch.</Callout>} />;
}
